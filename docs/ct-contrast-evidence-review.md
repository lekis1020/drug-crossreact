# CT contrast evidence review

Reviewed on 2026-11-28. This release covers intravascular iodinated contrast media. The dataset contains 10 agents in four formulation groups, eight agent pairs and 13 published observations. It is a focused review of the sources below. The graph uses reaction timing for color and line style. Each observation retains the original index agent, the second agent, the method, the result, and its limitations.

## Evidence used for the graph

| Primary source | Location checked | Findings used |
| --- | --- | --- |
| [Ahn et al., 2015](https://pubmed.ncbi.nlm.nih.gov/25729245/) | [Figure 2 and Results](https://jkms.org/DOIx.php?id=10.3346/jkms.2015.30.3.245) | In a Korean series of 23 patients, immediate iopromide reactors showed skin-test reactivity to iohexol (4/7 tested), iopamidol (3/6), ioversol (3/7), and iodixanol (2/6). The denominators are specific to the tested agent. |
| [Copaescu et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40813693/) | [Table 3, Figure 2G and Results](https://link.springer.com/article/10.1186/s13223-025-00982-3) | Prospective two-centre cohort of 20 selected adults with delayed reactions. After a positive delayed iohexol test, 15/15 tested positive to iodixanol. The full text counts one equivocal iopromide test in its combined 3/4 summary, represented in the DB as 2/4 positive and 1/4 equivocal. The reverse-direction skin-test results in two patients and one tolerated iohexol challenge are retained. A localized response during iobitridol challenge is recorded separately from skin-test findings. |
| [Patient-level re-exposure cohort, 2026](https://pubmed.ncbi.nlm.nih.gov/42942301/) | [Table 3 and Results](https://pmc.ncbi.nlm.nih.gov/articles/PMC13706518/) | Two patients with grade III immediate iohexol index reactions had grade II reactions after iodixanol at a subsequent CT. Neither received skin testing with these agents. The study documents recurrence after administration and leaves the pair-specific rate and mechanism undetermined. |

Formulation groups describe structure, ionicity and osmolality. They no longer generate presumed risk edges. A missing pair indicates an evidence gap in this dataset. Individual agent selection depends on the original reaction and the allergy evaluation. [ESUR 2025 guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC12559128/)

## Agent metadata and search

- Ioxaglate (Hexabrix) is an ionic low-osmolality dimer. Its U.S. label reports about 600 mOsm/kg of water. [FDA label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2015/018905s024lbl.pdf), [ACR Contrast Manual](https://www.acr.org/clinical-resources/clinical-tools-and-reference/contrast-manual)
- The iopamidol search aliases omit Isovist, for which the product label identifies iotrolan. The intravascular mode omits the enteral Gastrografin brand alias. [Bayer Isovist product information](https://pharma-navi.bayer.jp/isovist/basic-docs), [DailyMed Gastrografin label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8c2340e4-2b42-45dc-8fac-9960e8172547)

## Monitoring and candidates

The last search stored on the starting branch was 2026-03-25. The weekly workflow ran successfully on 2026-11-23 with a pending automation PR. Seven inherited candidates were screened against the intravascular agent-pair scope and retained with their review notes. None supplied an observation for this release. [Actions run](https://github.com/lekis1020/drug-crossreact/actions/runs/45093019749), [Candidate PR](https://github.com/lekis1020/drug-crossreact/pull/2)

The updated PubMed query was run on 2026-11-28 using a 248-day publication window. It returned 22 candidates, including 21 new IDs, for 28 cumulative records. The re-exposure study above was curated. Other candidates retain their individual screening status or await review. This search focuses on iodinated agents, reaction terminology, and pair-relevant testing or re-exposure. It can still retrieve incidental mentions, and a focused search can miss relevant studies.

Two examples for follow-up are the iodixanol-associated AGEP case and the 181-patient skin-test association study. Their abstracts identify relevant pairs. Detailed pair curation awaits checking the full case report or analysis tables. [AGEP case](https://pubmed.ncbi.nlm.nih.gov/42381551/), [Skin-test association study](https://pubmed.ncbi.nlm.nih.gov/39056227/)
