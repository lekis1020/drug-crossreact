import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createServer } from 'vite';

const db = JSON.parse(await readFile(new URL('../contrast_crossreact_db.json', import.meta.url), 'utf8'));
const allPhenotypes = { immediate: true, 'non-immediate': true };

test('contrast agents belong to exactly one matching formulation group', () => {
  const agents = new Map(db.agents.map((agent) => [agent.id, agent]));
  assert.equal(agents.size, db.agents.length);
  const grouped = db.agent_groups.flatMap((group) => group.agents);
  assert.equal(new Set(db.agent_groups.map((group) => group.group_id)).size, db.agent_groups.length);
  assert.equal(new Set(grouped).size, grouped.length);
  assert.deepEqual([...grouped].sort(), [...agents.keys()].sort());
  const ioxaglate = agents.get('ioxaglate');
  assert.deepEqual([ioxaglate.ionicity, ioxaglate.structure, ioxaglate.osmolality_class], ['ionic', 'dimer', 'low-osmolar']);
  assert.ok(db.agent_groups.find((group) => group.group_id === 'ionic_dimer_low_osmolar').agents.includes('ioxaglate'));
});

test('published pairs use distinct agents and attributable observations', () => {
  const agents = new Set(db.agents.map((agent) => agent.id));
  const keys = new Set();
  for (const { agent_a, agent_b, observations } of db.literature_confirmed_pairs) {
    assert.ok(agents.has(agent_a) && agents.has(agent_b));
    assert.notEqual(agent_a, agent_b);
    const key = [agent_a, agent_b].sort().join('|');
    assert.ok(!keys.has(key), `Duplicate pair ${key}`);
    keys.add(key);
    assert.ok(observations.length);
    const evidenceKeys = new Set();
    for (const item of observations) {
      assert.match(item.pmid, /^[1-9]\d*$/);
      assert.ok([agent_a, agent_b].includes(item.index_agent));
      assert.ok(Object.hasOwn(allPhenotypes, item.phenotype));
      assert.ok(['skin-test', 'provocation', 're-exposure'].includes(item.method));
      for (const field of ['locator', 'study_design', 'finding', 'limitation']) {
        assert.ok(item[field].trim(), `Empty ${field} in ${key}, PMID ${item.pmid}`);
      }
      const evidenceKey = [item.pmid, item.phenotype, item.method, item.index_agent].join('|');
      assert.ok(!evidenceKeys.has(evidenceKey), `Duplicate observation ${evidenceKey} in ${key}`);
      evidenceKeys.add(evidenceKey);
    }
  }
});

test('graph renders curated pairs only and preserves direction in timing filters', async () => {
  const vite = await createServer({ server: { middlewareMode: true, ws: false } });
  try {
    const { buildContrastGraphElements, getContrastEvidence, getContrastAgentsWithoutPairEvidence } =
      await vite.ssrLoadModule('/src/contrast/data/contrastGraphData.ts');
    const { searchContrastNodes } = await vite.ssrLoadModule('/src/data/searchAliases.ts');
    const { nodes, edges } = buildContrastGraphElements();
    assert.equal(nodes.length, db.agents.length);
    assert.equal(edges.length, db.literature_confirmed_pairs.length);
    assert.ok(edges.every((edge) => edge.observations.length));
    const pair = edges.find(({ source, target }) => source === 'iodixanol' && target === 'iohexol');
    assert.ok(pair);
    const immediate = getContrastEvidence(pair, { immediate: true, 'non-immediate': false });
    assert.deepEqual(immediate.map(({ indexLabel, agentName, method }) => [indexLabel, agentName, method]),
      [['Iohexol', 'Iodixanol', 're-exposure']]);
    const delayed = getContrastEvidence(pair, { immediate: false, 'non-immediate': true });
    assert.ok(delayed.some((item) => item.indexLabel === 'Iohexol' && item.finding.includes('15/15')));
    assert.ok(delayed.some((item) => item.indexLabel === 'Iodixanol' && item.method === 'provocation'));
    assert.ok(getContrastAgentsWithoutPairEvidence('iohexol').some((node) => node.id === 'iomeprol'));
    assert.equal(searchContrastNodes(nodes, 'Isovue')[0]?.id, 'iopamidol');
    assert.equal(searchContrastNodes(nodes, 'Isovist').length, 0);
    assert.equal(searchContrastNodes(nodes, 'Gastrografin').length, 0);
  } finally {
    await vite.close();
  }
});
