import type { Proof } from "../../../../src/lib/observations";

export type SovereignEvidence = {
  id: string;
  sourceUrl: string;
  archive: Proof;
  fixturePath: string;
  sha256: string;
  figures: [string, string];
  parts: [RegExp, string][];
  scale?: number[];
  pdf?: boolean;
  redirect?: string;
  blocked?: string;
};

// Raw tokens preserve the source's separators, units and date wording.
export const evidence: SovereignEvidence[] = [
  {
    id: "souv-01",
    sourceUrl: "https://www.eurohpc-ju.europa.eu/jupiter-launching-europes-exascale-era-2025-09-05_en",
    archive: {
      digest: "af6b049252988487e8f2dc66eccc267d3ff146d4cbea25f047a042785d77e5a9",
      capturedAt: "2027-01-01T12:47:25.621852Z",
    },
    fixturePath: "ia-souveraine/souv-01.html",
    sha256: "ccd5a5d1ee63bc85e0c9ea5fbaaffe9686e79b75a8a8c3e46f51589ee1105db6",
    figures: [
      "1 ExaFLOP/s (1er exascale européen)",
      "1 ExaFLOP/s (Europe's 1st exascale)",
    ],
    parts: [
      [/JUPITER stands as the first European supercomputer[^<]+\((\d+) ExaFLOP\/s\)/, "1"],
    ],
  },
  {
    id: "souv-02",
    sourceUrl: "https://www.eurohpc-ju.europa.eu/contract-signed-alice-recoque-europes-new-exascale-supercomputer-2025-11-18_en",
    archive: {
      digest: "b2e6157c636b478c775cce0baf1d5aef2ec2dbec895f8d6f571a5bc8a988dc2c",
      capturedAt: "2027-01-01T12:47:27.598621Z",
    },
    fixturePath: "ia-souveraine/souv-02.html",
    sha256: "a5debe6e6ccaa311cd97e5793394a456dbdbb63b322bf35deabcc077bf45f2e4",
    figures: [
      "354,8 M€ (2e exascale européen)",
      "€354.8M (Europe's 2nd exascale)",
    ],
    scale: [1000000],
    parts: [
      [/Alice Recoque will be co-funded with a total budget of EUR (\d{3} \d{3} \d{3}) for the acquisition, delivery, installation and maintenance/, "354 800 000"],
    ],
  },
  {
    id: "souv-03",
    sourceUrl: "https://www.genci.fr/actualites/supercalculateur-jean-zay-la-france-demultiplie-sa-puissance-de-calcul-et-dia-au-service",
    archive: {
      digest: "ee773681023f00aeb0558eee29d20c0cb1decfa208898c53dfe456b3830687ed",
      capturedAt: "2027-01-01T12:47:32.851474Z",
    },
    fixturePath: "ia-souveraine/souv-03.html",
    sha256: "3ad7519e34db9db2d1e39b980080aad5508cd2963c1aa6fee6c25cd6ad807c85",
    figures: [
      "125,9 pétaflops et 100 pétaoctets",
      "125.9 petaflops and 100 petabytes",
    ],
    parts: [
      [/Jean Zay 4 dispose désormais de (\d+,\d+) pétaflops de puissance de calcul 64 bits/, "125,9"],
      [/Les capacités de stockage du supercalculateur ont également été accrues pour atteindre de l’ordre de (\d+) pétaoctets/, "100"],
    ],
  },
  {
    id: "souv-04",
    sourceUrl: "https://www.eurohpc-ju.europa.eu/contract-signed-alice-recoque-europes-new-exascale-supercomputer-2025-11-18_en",
    archive: {
      digest: "b2e6157c636b478c775cce0baf1d5aef2ec2dbec895f8d6f571a5bc8a988dc2c",
      capturedAt: "2027-01-01T12:47:27.598621Z",
    },
    fixturePath: "ia-souveraine/souv-04.html",
    sha256: "d174f416e85b981253cfbb3b447732f2b548d6a40bc26c726a9a949f168bc7e1",
    figures: [
      "11 supercalculateurs acquis",
      "11 supercomputers procured",
    ],
    parts: [
      [/EuroHPC JU has already procured[^<]*<a [^>]+>(\d+) supercomputers<\/a>, distributed across Europe/, "11"],
    ],
  },
  {
    id: "souv-05",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/ai-factories",
    archive: {
      digest: "0c5a31dd3c84e1428ebfd314dc88585a3806a0ad373d099cfc824f1525d81349",
      capturedAt: "2027-01-01T12:47:27.363129Z",
    },
    fixturePath: "ia-souveraine/souv-05.html",
    sha256: "f40fecceaebd8090c569e8fe4be702e46fe64fea5bb3482ea072ff7bf90bd845",
    figures: [
      "19 AI Factories et 13 Antennas",
      "19 AI Factories and 13 Antennas",
    ],
    parts: [
      [/Currently, (\d+) AI Factories/, "19"],
      [/AI Factories and (\d+) Antennas/, "13"],
    ],
  },
  {
    id: "souv-06",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/ai-factories",
    archive: {
      digest: "0c5a31dd3c84e1428ebfd314dc88585a3806a0ad373d099cfc824f1525d81349",
      capturedAt: "2027-01-01T12:47:27.363129Z",
    },
    fixturePath: "ia-souveraine/souv-06.html",
    sha256: "c7103362cd99193fc9bd36fbed01e1b0934eb882f40889dbbb84c5413e9b2863",
    figures: [
      "Au moins 9 machines (capacité x3)",
      "At least 9 systems (>3x capacity)",
    ],
    parts: [
      [/at least (\d+) new AI optimised supercomputers will be procured/, "9"],
      [/more than (triple) the current EuroHPC AI computing capacity/, "triple"],
    ],
  },
  {
    id: "souv-07",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/ai-factories",
    archive: {
      digest: "0c5a31dd3c84e1428ebfd314dc88585a3806a0ad373d099cfc824f1525d81349",
      capturedAt: "2027-01-01T12:47:27.363129Z",
    },
    fixturePath: "ia-souveraine/souv-07.html",
    sha256: "701f9e6b589d089e25a618074cd4a07f13c81b70ee394da7076c3714036afa3a",
    figures: [
      "Jusqu'à 7 sites (>100 000 puces IA chacun)",
      "Up to 7 sites (>100,000 AI chips each)",
    ],
    parts: [
      [/to establish up to (seven) AI Gigafactories across Europe/, "seven"],
      [/over (\d{3},\d{3}) advanced AI processors/, "100,000"],
    ],
  },
  {
    id: "souv-08",
    sourceUrl: "https://hai.stanford.edu/ai-index/2026-ai-index-report/research-and-development",
    archive: {
      digest: "51e80596131fed379caf5a01f3cbaa6b088417870b224893d7cac22e348c4928",
      capturedAt: "2027-01-01T12:47:20.505252Z",
    },
    fixturePath: "ia-souveraine/souv-08.html",
    sha256: "442cdae4c2b7948ec64d3d8032f9e73397776d702319618b0fd27433e289f2e8",
    figures: [
      "17,1 M équivalents H100 / 5 427 data centers aux États-Unis",
      "17.1M H100-equivalents / 5,427 U.S. data centers",
    ],
    parts: [
      [/Global AI compute capacity grew 3\.3x per year since 2022, reaching (\d+\.\d+) million H100-equivalents\.<\/h4>/, "17.1"],
      [/<p>The United States hosts (\d,\d{3}) data centers/, "5,427"],
    ],
  },
  {
    id: "souv-09",
    sourceUrl: "https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_25_467/IP_25_467_EN.pdf",
    archive: {
      digest: "755eeac49e612fd6f4d1ad7c4cd01a5d39d1af5a0599d725576e4db91d46182c",
      capturedAt: "2027-01-01T12:47:20.550848Z",
    },
    fixturePath: "ia-souveraine/souv-09.txt",
    sha256: "ff00ac202c82ca2fb590915ea6eacfa8c647593afcc452b37ed9081761baea23",
    figures: [
      "200 Md€",
      "€200 billion",
    ],
    pdf: true,
    parts: [
      [/has launched InvestAI, an initiative to mobilise €(\d+) billion for investment in AI/, "200"],
    ],
  },
  {
    id: "souv-10",
    sourceUrl: "https://commission.europa.eu/topics/competitiveness/competitiveness-coordination-tool-projects/ai-gigafactories_en",
    archive: {
      digest: "46d29876412fa6a3b435e16bbba0e2501418386421c54b487a236d778130e026",
      capturedAt: "2027-01-01T12:47:32.920748Z",
    },
    fixturePath: "ia-souveraine/souv-10.html",
    sha256: "587cde6cd21049dcdb3d99549f3311dd8ea8e3847035efb49d93469bd664ca9e",
    figures: [
      "20 Md€",
      "€20 billion",
    ],
    parts: [
      [/announced in February 2025 that EUR (\d+) billion will be mobilised to finance the deployment of several AIGF/, "20"],
    ],
  },
  {
    id: "souv-11",
    sourceUrl: "https://www.info.gouv.fr/actualite/paris-accueille-le-sommet-pour-laction-sur-lia",
    archive: {
      digest: "5beb9b01c310b887eb6bc20eccff1fe6e79a5d9487b55c613bb236650c5d42c4",
      capturedAt: "2027-01-01T12:53:09.692348Z",
    },
    fixturePath: "ia-souveraine/souv-11.html",
    sha256: "fa409741472b49ce5bed5b7ba587d1717f18c6be9c0c5e61bbdf9e999da3fc83",
    figures: [
      "109 Md€",
      "€109 billion",
    ],
    parts: [
      [/le 9 février 2025, que <b>(\d+) milliards d’euros allaient être investis en France<\/b> par des entreprises privées dans l’IA/, "109"],
    ],
  },
  {
    id: "souv-12",
    sourceUrl: "https://www.info.gouv.fr/actualite/ia-une-nouvelle-impulsion-pour-la-strategie-nationale",
    archive: {
      digest: "63ca5b92268cb67dbf6e8fb3432a65744016217f5f6e5d476a11db68b1435979",
      capturedAt: "2027-01-01T12:53:12.620316Z",
    },
    fixturePath: "ia-souveraine/souv-12.html",
    sha256: "f6390f6d7626d85e797ffc689d83e323ad07963f91f55b6fa898da39583e52a0",
    figures: [
      "35 sites prêts à l'emploi",
      "35 ready-to-use sites",
    ],
    parts: [
      [/<b>(\d+) sites « prêts à l’emploi » ont été identifiés<\/b> pour des projets de centres de données en France métropolitaine/, "35"],
    ],
  },
  {
    id: "souv-13",
    sourceUrl: "https://www.info.gouv.fr/actualite/ia-une-nouvelle-impulsion-pour-la-strategie-nationale",
    archive: {
      digest: "63ca5b92268cb67dbf6e8fb3432a65744016217f5f6e5d476a11db68b1435979",
      capturedAt: "2027-01-01T12:53:12.620316Z",
    },
    fixturePath: "ia-souveraine/souv-13.html",
    sha256: "0f7eb143692428601d3498daeef9015ea7dcf61c5ce73b60eb141331a951ad51",
    figures: [
      "360 M€ (9 pôles, 100 000 personnes formées)",
      "€360M (9 clusters, 100,000 trained)",
    ],
    parts: [
      [/Financé à hauteur de (\d+) millions d’euros, <b>le programme<\/b> « <b><i>IA Clusters<\/i>/, "360"],
      [/d’atteindre <b>(\d{3} \d{3}) personnes formées/, "100 000"],
      [/<b>(Neuf) pôles de formation et d’excellence <\/b>en IA sont créés, avec l’objectif pour 2030/, "Neuf"],
    ],
  },
  {
    id: "souv-14",
    sourceUrl: "https://presse.bpifrance.fr/bpifrance-dresse-le-bilan-sur-le-deploiement-de-ses-dispositifs-visant-a-developper-lecosysteme-ia-et-soutenir-lappropriation-de-lintelligence-artificielle-par-les-entreprises-francaises",
    archive: {
      digest: "79993546b08f7c2489b893f835a1a053987723f57e311ff770a0ad7babf237e4",
      capturedAt: "2027-01-01T12:47:30.447505Z",
    },
    fixturePath: "ia-souveraine/souv-14.html",
    sha256: "05c926e47bbf365782c6486e8aeebdf5183b2ad42e9583b01e0ee7536405a312",
    figures: [
      "3,9 Md€ déployés (10 Md€ visés d'ici 2030)",
      "€3.9B deployed (€10B target by 2030)",
    ],
    redirect: "https://presse.bpifrance.fr/bpifrance-dresse-le-bilan-sur-le-deploiement-de-ses-dispositifs-visant-a-developper-lecosysteme-ia-et-soutenir-lappropriation-de-lintelligence-artificielle-par-les-entreprises-francaises/?lang=fra",
    parts: [
      [/financement des projets IA est monté en puissance depuis 2015, avec (\d+,\d+) Md€ atteints à fin 2025/, "3,9"],
      [/pour la France à hauteur de (\d+) Md€ d\x27ici 2030\. Bpifrance souhaite/, "10"],
    ],
  },
  {
    id: "souv-15",
    sourceUrl: "https://www.economie.gouv.fr/actualites/ia-des-investissements-records-annonces-lors-du-sommet-choose-france-2025",
    archive: {
      digest: "0a2b0625195d00cd77e42b279af0532597e0240ab357f5f752469dcca9b0b441",
      capturedAt: "2027-01-01T12:53:15.503014Z",
    },
    fixturePath: "ia-souveraine/souv-15.html",
    sha256: "79f33d0728bbab412564e20b0d9a7dd2a86990e3285752f43b6ce0c87979879e",
    figures: [
      "27,2 Md€ annoncés",
      "€27.2 billion announced",
    ],
    parts: [
      [/Brookfield<\/strong> : (\d+) milliards d’euros/, "10"],
      [/Mistral et NVidia<\/strong> : (\d+,\d+) milliards d’euros/, "8,5"],
      [/Prologis<\/strong> : (\d+,\d+) milliards d’euros/, "6,4"],
      [/Digital Reality<\/strong> : (\d+,\d+) milliards d’euros/, "2,3"],
    ],
  },
  {
    id: "souv-16",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/ai-factories",
    archive: {
      digest: "0c5a31dd3c84e1428ebfd314dc88585a3806a0ad373d099cfc824f1525d81349",
      capturedAt: "2027-01-01T12:47:27.363129Z",
    },
    fixturePath: "ia-souveraine/souv-16.html",
    sha256: "83e2230d3f4b975ec746db75c89dcdc09a7c80b8ad6e3dfa330a70ad1d4717c6",
    figures: [
      "10 Md€ publics pour >=20 Md€ privés",
      "€10B public for >=€20B private",
    ],
    parts: [
      [/supported by up to €(\d+) billion in EU and national funding/, "10"],
      [/expected to unlock at least €(\d+) billion in private investment/, "20"],
    ],
  },
  {
    id: "souv-17",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    archive: {
      digest: "5bd037575f67c8f451c17ab6a341c2010d67396eb9d21dc54e0ca1212bbc5bde",
      capturedAt: "2027-01-01T12:47:29.314042Z",
    },
    fixturePath: "ia-souveraine/souv-17.html",
    sha256: "2bc719518831093f04de88953b31bb64e44dfbaaf2600f179a7aef5a69d84a8e",
    figures: [
      "4 niveaux de risque",
      "4 risk tiers",
    ],
    parts: [
      [/The AI Act defines (\d+) levels of risk for AI systems:[\s\S]*?alt="pyramid showing the four levels of risk: Unacceptable risk; High-risk; limited risk, minimal or no risk"/, "4"],
    ],
  },
  {
    id: "souv-18",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    archive: {
      digest: "5bd037575f67c8f451c17ab6a341c2010d67396eb9d21dc54e0ca1212bbc5bde",
      capturedAt: "2027-01-01T12:47:29.314042Z",
    },
    fixturePath: "ia-souveraine/souv-18.html",
    sha256: "167403043f4ba482994097ffe49550342afa5a305a6798ff90c22ef244cf9b68",
    figures: [
      "Février 2025",
      "February 2025",
    ],
    parts: [
      [/Prohibitions 1-8 became effective in (February \d{4})/, "February 2025"],
      [/prohibited AI practices and AI literacy obligations entered into application from (\d+ February \d{4})/, "2 February 2025"],
    ],
  },
  {
    id: "souv-19",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    archive: {
      digest: "5bd037575f67c8f451c17ab6a341c2010d67396eb9d21dc54e0ca1212bbc5bde",
      capturedAt: "2027-01-01T12:47:29.314042Z",
    },
    fixturePath: "ia-souveraine/souv-19.html",
    sha256: "5ce933fbfc99771754079f3883db7f94849611c95c9b2a248ec710e87cbba98f",
    figures: [
      "Août 2025",
      "August 2025",
    ],
    parts: [
      [/The AI Act rules on GPAI became effective in (August \d{4})/, "August 2025"],
      [/the governance rules and the obligations for GPAI models became applicable on (\d+ August \d{4})/, "2 August 2025"],
    ],
  },
  {
    id: "souv-20",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    archive: {
      digest: "5bd037575f67c8f451c17ab6a341c2010d67396eb9d21dc54e0ca1212bbc5bde",
      capturedAt: "2027-01-01T12:47:29.314042Z",
    },
    fixturePath: "ia-souveraine/souv-20.html",
    sha256: "b0595c2fb313246488ff4f7cc06e35c5117a1c5e2e729aa7e62e34946acbb68f",
    figures: [
      "Août 2026",
      "August 2026",
    ],
    parts: [
      [/The transparency rules of the AI Act will come into effect in (August \d{4})/, "August 2026"],
    ],
  },
  {
    id: "souv-21",
    sourceUrl: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    archive: {
      digest: "5bd037575f67c8f451c17ab6a341c2010d67396eb9d21dc54e0ca1212bbc5bde",
      capturedAt: "2027-01-01T12:47:29.314042Z",
    },
    fixturePath: "ia-souveraine/souv-21.html",
    sha256: "f411ed4298176783885263334a884dffdee637a5603fc2a9fedf5d974ff2cd0f",
    figures: [
      "2 décembre 2027",
      "December 2, 2027",
    ],
    blocked: "The displayed scope includes regulated-product safety components. The Commission assigns Annex I products 2 August 2028 and reserves 2 December 2027 for Annex III. Editorial scope needs approval.",
    parts: [
      [/Starting on (\d+ December \d{4}),<strong> high-risk AI systems<\/strong> will be subject to <strong>strict obligations<\/strong>/, "2 December 2027"],
      [/have an extended transition period until (\d+ August \d{4}) and the rules for high-risk use cases/, "2 August 2028"],
    ],
  },
  {
    id: "souv-22",
    sourceUrl: "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-99",
    archive: {
      digest: "5aff70e86c3ff5a1264a28aa1d33ff95bf14d7ecd035d073bb584ad33f9aeaa2",
      capturedAt: "2027-01-01T12:47:33.275729Z",
    },
    fixturePath: "ia-souveraine/souv-22.html",
    sha256: "20184e7c7b3086396645dc5bcab7b35964e785302fb21beef8e8a88ffa5454b5",
    figures: [
      "35 M€ ou 7 % du CA mondial",
      "€35M or 7% of global turnover",
    ],
    scale: [1000000],
    parts: [
      [/3\.&nbsp;&nbsp; +Non-compliance with the prohibition[^<]+?up to EUR (\d{1,2}&nbsp;\d{3}&nbsp;\d{3})/, "35&nbsp;000&nbsp;000"],
      [/3\.&nbsp;&nbsp; +Non-compliance with the prohibition[^<]+?up to (\d+) % of its total worldwide annual turnover/, "7"],
    ],
  },
  {
    id: "souv-23",
    sourceUrl: "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-99",
    archive: {
      digest: "5aff70e86c3ff5a1264a28aa1d33ff95bf14d7ecd035d073bb584ad33f9aeaa2",
      capturedAt: "2027-01-01T12:47:33.275729Z",
    },
    fixturePath: "ia-souveraine/souv-23.html",
    sha256: "a35171e749a93e1fcca4a4a2e5b39bfa87e3b5bf5198c9720a5aed52b2a217eb",
    figures: [
      "15 M€ ou 3 % du CA mondial",
      "€15M or 3% of global turnover",
    ],
    scale: [1000000],
    parts: [
      [/4\.&nbsp;&nbsp; +Non-compliance with any[^<]+?up to EUR (\d{1,2}&nbsp;\d{3}&nbsp;\d{3})/, "15&nbsp;000&nbsp;000"],
      [/4\.&nbsp;&nbsp; +Non-compliance with any[^<]+?up to (\d+) % of its total worldwide annual turnover/, "3"],
    ],
  },
  {
    id: "souv-24",
    sourceUrl: "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-99",
    archive: {
      digest: "5aff70e86c3ff5a1264a28aa1d33ff95bf14d7ecd035d073bb584ad33f9aeaa2",
      capturedAt: "2027-01-01T12:47:33.275729Z",
    },
    fixturePath: "ia-souveraine/souv-24.html",
    sha256: "3ca60e9f0828081e2700a914043c6b01936b7b22420146b45ad265a10b75e773",
    figures: [
      "7,5 M€ ou 1 % du CA mondial",
      "€7.5M or 1% of global turnover",
    ],
    scale: [1000000],
    parts: [
      [/5\.&nbsp;&nbsp; +The supply of incorrect[^<]+?up to EUR (\d{1,2}&nbsp;\d{3}&nbsp;\d{3})/, "7&nbsp;500&nbsp;000"],
      [/5\.&nbsp;&nbsp; +The supply of incorrect[^<]+?up to (\d+) % of its total worldwide annual turnover/, "1"],
    ],
  },
  {
    id: "souv-25",
    sourceUrl: "https://messervices.cyber.gouv.fr/visas/catalogue-produits-services-profils-de-protection-sites-certifies-qualifies-agrees-anssi.pdf",
    archive: {
      digest: "af3cfbe70d7af144dba5e76b62f4f0dedee41c5a96bda05453d84a626792d356",
      capturedAt: "2027-01-01T12:47:33.665025Z",
    },
    fixturePath: "ia-souveraine/souv-25.txt",
    sha256: "bdb346be4a80ab0916cef8256cba1465d7e5bd230f53d9e06b2610c418eca330",
    figures: [
      "32 services qualifiés (15 prestataires)",
      "32 qualified services (15 providers)",
    ],
    pdf: true,
    parts: [
    ],
  },
  {
    id: "souv-26",
    sourceUrl: "https://cyber.gouv.fr/offre-de-service/solutions-certifiees-et-qualifiees/services-de-securite-evalue/solutions-en-cours-de-qualification/prestataires-secnumcloud/",
    archive: {
      digest: "668946bd9d971e11be8602e1bf02c2c69e5da760e0c8cab8f50897cf319dbbea",
      capturedAt: "2027-01-01T12:53:57.476307Z",
    },
    fixturePath: "ia-souveraine/souv-26.html",
    sha256: "389eb6b6795c505c5438a4569a268deeb679f7f0bab19ae6772191736b4a0e9a",
    figures: [
      "11 prestataires publics en cours",
      "11 providers publicly in progress",
    ],
    blocked: "The archived ANSSI page from 14 December 2026 lists 14 distinct provider cards. A 28 December 2026 primary snapshot showing 11 providers or an editorial correction is needed.",
    parts: [
    ],
  },
  {
    id: "souv-27",
    sourceUrl: "https://messervices.cyber.gouv.fr/visas/catalogue-produits-services-profils-de-protection-sites-certifies-qualifies-agrees-anssi.pdf",
    archive: {
      digest: "af3cfbe70d7af144dba5e76b62f4f0dedee41c5a96bda05453d84a626792d356",
      capturedAt: "2027-01-01T12:47:33.665025Z",
    },
    fixturePath: "ia-souveraine/souv-25.txt",
    sha256: "bdb346be4a80ab0916cef8256cba1465d7e5bd230f53d9e06b2610c418eca330",
    figures: [
      "20 nouvelles décisions en 2026",
      "20 new qualification decisions in 2026",
    ],
    blocked: "The 17 December catalogue has 19 distinct qualification decisions starting in 2026. An additional dated decision in a matching primary snapshot or an editorial correction is needed.",
    pdf: true,
    parts: [
    ],
  },
  {
    id: "souv-28",
    sourceUrl: "https://www.cnil.fr/fr/bilan-sanctions-2025",
    archive: {
      digest: "6bce402dd0ea71361e82dba9d7ec64f3ba480c87090ba8f4295311445773ed41",
      capturedAt: "2027-01-01T12:47:37.054487Z",
    },
    fixturePath: "ia-souveraine/souv-28.html",
    sha256: "66d997267f20416c131bc408ee3330301bd30f2b1e78152a2da34f3f548fe878",
    figures: [
      "486,8 M€ d'amendes en 2025",
      "€486.8M in fines in 2025",
    ],
    scale: [1000000],
    blocked: "Exact total is EUR 486,839,500, or 486.8395 million. Both valueInput fields store 486.84. Editorial approval is needed for an exact value or a rounding policy.",
    parts: [
      [/<strong>pour un montant total de (\d{3}&nbsp;\d{3}&nbsp;\d{3}) euros<\/strong>/, "486&nbsp;839&nbsp;500"],
    ],
  },
  {
    id: "souv-29",
    sourceUrl: "https://www.cnil.fr/fr/bilan-sanctions-2025",
    archive: {
      digest: "6bce402dd0ea71361e82dba9d7ec64f3ba480c87090ba8f4295311445773ed41",
      capturedAt: "2027-01-01T12:47:37.054487Z",
    },
    fixturePath: "ia-souveraine/souv-29.html",
    sha256: "93dd5f96a56d50f4a1461b2409d1e16c1b8e9e2df16f6bf46445ce3195bb08e3",
    figures: [
      "83 sanctions et 259 décisions",
      "83 sanctions and 259 decisions",
    ],
    parts: [
      [/En 2025, <strong>(\d+) sanctions ont été prononcées par la CNIL/, "83"],
      [/<strong>(\d+) <\/strong>décisions/, "259"],
      [/Ces sanctions comportent <strong>(\d+)<\/strong> amendes/, "78"],
    ],
  },
  {
    id: "souv-30",
    sourceUrl: "https://www.insee.fr/fr/statistiques/9025878",
    archive: {
      digest: "0ebe32fda3eb45cc0b179352ecae156cac3d9879f09a6c0b8b680c76a6c82ded",
      capturedAt: "2027-01-01T12:47:29.116511Z",
    },
    fixturePath: "ia-souveraine/souv-30.html",
    sha256: "851531b1a67b05da8846f0638b5b1c23b7411da8f013dd374388d11e7c9280b3",
    figures: [
      "43 % (données) et 42 % (juridique)",
      "43% (data) and 42% (legal)",
    ],
    parts: [
      [/(\d+)&nbsp;% ont des inquiétudes\s+concernant la violation de la protection des données et de la vie privée/, "43"],
      [/(\d+) % évoquent\s+un manque de clarté juridique/, "42"],
    ],
  },
];
