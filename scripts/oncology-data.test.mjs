import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createServer } from 'vite';

const db = JSON.parse(await readFile(new URL('../oncology_crossreact_db.json', import.meta.url), 'utf8'));
const pairKey = (first, second) => [first, second].sort().join('|');

test('reviewed oncology observations have unique directions, valid methods and original sources', () => {
  const agents = new Set(db.agents.map(({ id }) => id));
  const grouped = db.agent_groups.flatMap((group) => group.agents);
  assert.equal(agents.size, db.agents.length);
  assert.deepEqual(grouped.sort(), [...agents].sort());
  assert.equal(new Set(db.agent_groups.map((group) => group.group_id)).size, db.agent_groups.length);
  assert.match(db.metadata.last_evidence_review_at, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(db.literature_monitoring.checked_at, null);

  const pairs = new Set();
  const ids = new Set();
  const pmids = new Set();
  for (const { agent_a, agent_b, observations } of db.literature_confirmed_pairs) {
    assert.ok(agents.has(agent_a) && agents.has(agent_b));
    assert.notEqual(agent_a, agent_b);
    const key = pairKey(agent_a, agent_b);
    assert.ok(!pairs.has(key), `Duplicate pair ${key}`);
    pairs.add(key);
    assert.ok(observations.length);

    for (const item of observations) {
      assert.ok(!ids.has(item.id), `Duplicate observation ${item.id}`);
      ids.add(item.id);
      assert.match(item.pmid, /^[1-9]\d*$/);
      pmids.add(item.pmid);
      assert.equal(new URL(db.publications[item.pmid]).protocol, 'https:');
      assert.ok([agent_a, agent_b].includes(item.index_agent));
      assert.ok(['skin-test', 'administration', 'enzyme-activity'].includes(item.method));
      for (const field of ['locator', 'phenotype', 'study_design', 'finding', 'limitation']) {
        assert.ok(item[field].trim(), `Empty ${field} in ${item.id}`);
      }
    }
  }
  assert.deepEqual(Object.keys(db.publications).sort(), [...pmids].sort());
});

test('graph preserves observed directions and methods and keeps formulation aliases distinct', async () => {
  const vite = await createServer({ server: { middlewareMode: true, ws: false } });
  try {
    const { buildOncologyGraphElements, createOncologyFilters, getOncologyEvidence, getOncologyAgentsWithoutPairEvidence } =
      await vite.ssrLoadModule('/src/oncology/data/oncologyGraphData.ts');
    const { searchOncologyNodes } = await vite.ssrLoadModule('/src/data/searchAliases.ts');
    const { nodes, edges } = buildOncologyGraphElements();
    assert.equal(nodes.length, db.agents.length);
    assert.deepEqual(
      edges.map(({ source, target }) => pairKey(source, target)).sort(),
      db.literature_confirmed_pairs.map(({ agent_a, agent_b }) => pairKey(agent_a, agent_b)).sort(),
    );

    const cisplatinPair = edges.find(({ source, target }) => pairKey(source, target) === 'carboplatin|cisplatin');
    assert.ok(cisplatinPair);
    const { methods } = createOncologyFilters();
    const skin = getOncologyEvidence(cisplatinPair, { ...methods, administration: false });
    assert.deepEqual(skin.map(({ indexLabel, agentName }) => [indexLabel, agentName]),
      [['Carboplatin', 'Cisplatin'], ['Cisplatin', 'Carboplatin']]);
    const administration = getOncologyEvidence(cisplatinPair, { ...methods, 'skin-test': false });
    assert.deepEqual(administration.map(({ index_agent, method, pmid }) => [index_agent, method, pmid]), [
      ['carboplatin', 'administration', '30776524'],
      ['carboplatin', 'administration', '33562736'],
    ]);
    assert.equal(getOncologyEvidence(cisplatinPair, { ...methods, administration: false, 'skin-test': false }).length, 0);

    const unknown = getOncologyAgentsWithoutPairEvidence('doxorubicin');
    assert.deepEqual(unknown.map(({ id }) => id), ['daunorubicin', 'pegylated_liposomal_doxorubicin']);
    for (const [brand, id] of Object.entries({
      Taxol: 'paclitaxel', Abraxane: 'nab_paclitaxel', Erwinaze: 'asparaginase_erwinia',
      Rylaze: 'asparaginase_erwinia_recombinant', Enrylaze: 'asparaginase_erwinia_recombinant',
    })) {
      assert.equal(searchOncologyNodes(nodes, brand)[0]?.id, id);
    }
  } finally {
    await vite.close();
  }
});
