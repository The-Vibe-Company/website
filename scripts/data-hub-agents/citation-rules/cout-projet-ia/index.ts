import type { CitationRule } from "../../citations";

const gartner = {
  sourceUrl: "https://www.gartner.com/en/newsroom/press-releases/2026-11-12-gartner-forecasts-artificial-intelligence-infrastructure-spending-to-represent-59-percent-of-total-global-artificial-intelligence-spending-in-2027",
  archive: {
    digest: "1d3c5de84ef7c1b211b2f47d22aebc4a616ae2969d30e07b153e327cf0d53a70",
    capturedAt: "2027-01-01T12:53:02.924325Z",
  },
};

const stanfordEconomy = {
  sourceUrl: "https://hai.stanford.edu/ai-index/2026-ai-index-report/economy",
  archive: {
    digest: "ecb531a506a8f9746e3f42de69f09a8b8d49af7fbf6375990a286ef30f12eede",
    capturedAt: "2027-01-01T12:47:16.519523Z",
  },
};

const oecd = {
  sourceUrl: "https://www.oecd.org/en/about/news/press-releases/2026/11/oecd-digital-economy-and-society-outlook-2026.html",
  archive: {
    digest: "4980247796349c5ea763214f20acf0d23b1313f821db6d5e2a7eb4e5cb86e59c",
    capturedAt: "2027-01-01T12:51:49.735404Z",
  },
};

const franceNum = {
  sourceUrl: "https://www.entreprises.gouv.fr/espace-presse/barometre-france-num-2026-quatre-tpe-pme-sur-dix-utilisent-desormais-lintelligence",
  archive: {
    digest: "62d0a4e59250c0de417cbe454f86d690f4b36fafb63b51cb4091c56afdede065",
    capturedAt: "2027-01-01T12:52:27.887381Z",
  },
};

const bpifranceDiag = {
  sourceUrl: "https://www.bpifrance.fr/catalogue-offres/diag-data-ia",
  archive: {
    digest: "29808fc9a8e8959139d64eb816de984d7380102d478006ced2dda7dc157a0da1",
    capturedAt: "2027-01-02T08:04:53.244986Z",
  },
};

const stanfordInference = {
  sourceUrl: "https://hai.stanford.edu/news/ai-index-2025-state-of-ai-in-10-charts",
  archive: {
    digest: "e0d820615cc36f00361e1666d28159beff2dc4c4fdd09a365ba5ae74fecae8e7",
    capturedAt: "2027-01-01T12:47:19.352951Z",
  },
};

const insee = {
  sourceUrl: "https://www.insee.fr/fr/statistiques/9025878",
  archive: {
    digest: "0ebe32fda3eb45cc0b179352ecae156cac3d9879f09a6c0b8b680c76a6c82ded",
    capturedAt: "2027-01-01T12:47:29.116511Z",
  },
};

const anthropic = {
  sourceUrl: "https://www.anthropic.com/research/estimating-productivity-gains",
  archive: {
    digest: "b4930a38cd06cc5bb5b0123648c0c4ace4eb18c3f60ec2146631476fb7dce95e",
    capturedAt: "2027-01-01T12:47:16.777591Z",
  },
};

const openai = {
  sourceUrl: "https://openai.com/business/guides-and-resources/the-state-of-enterprise-ai-2025-report/",
  archive: {
    digest: "187ff5242190ce8756d12810ce98eed57375edf47101b0c91510cf70b49a1174",
    capturedAt: "2027-01-01T12:47:18.056705Z",
  },
};

const gartnerTable = {
  ...gartner,
  fixturePath: "cout-projet-ia/gartnerTable.html",
  sha256: "c2ad156dbaddd00a39a2c7f7a67bcd28524fd1a7f16e2a91ecc7898292e119e4",
};

const cout09 = {
  ...gartner,
  fixturePath: "cout-projet-ia/cout09.html",
  sha256: "7f3dc12194f59baf0b8bd40c71bfaf75c65ed85d32bbc615835e1b423c6a35c0",
};

const cout10 = {
  ...gartner,
  fixturePath: "cout-projet-ia/cout10.html",
  sha256: "14ac2135ef8f7dcf1912a6f00b7b6a9a51165f152c15d49799dcb62479cc5027",
};

const cout13 = {
  ...gartner,
  fixturePath: "cout-projet-ia/cout13.html",
  sha256: "784e98d3cbebdd25898ead9a1369ad5e97808dfaac466462752b00c27dd4b81f",
};

const cout04 = {
  ...stanfordEconomy,
  fixturePath: "cout-projet-ia/cout04.html",
  sha256: "9e165234d3ecbf3c7b0f5f1b5557358a69ae55938ad8dcb952e41eb45475ffa4",
};

const cout05 = {
  ...oecd,
  fixturePath: "cout-projet-ia/cout05.html",
  sha256: "ce38c12421f2832b1aa45cdf97c1230ce8a671faae31428a45b9795842386fc2",
};

const cout06 = {
  ...franceNum,
  fixturePath: "cout-projet-ia/cout06.html",
  sha256: "06510cc39d13cedf75c225a8d1992ee8e4cf7528fbac3cb2dae62b2ef57e2f68",
};

const cout07 = {
  ...bpifranceDiag,
  fixturePath: "cout-projet-ia/cout07.html",
  sha256: "2edfb1c95ba6360d71b5a05dfd403b48fb6108fdfae57b689227acb773e166da",
};

const cout15 = {
  ...stanfordInference,
  fixturePath: "cout-projet-ia/cout15.html",
  sha256: "2e0f32725923727cab0596eacd663d9c1b924c1ac84bef2eb15436548724e394",
};

const cout23 = {
  ...insee,
  fixturePath: "cout-projet-ia/cout23.html",
  sha256: "f6721aaaf95cb28f761bce2a07e8b3eefea389f5378cb3e916ddeb99ff47962d",
};

const inseeNonUsers = {
  ...insee,
  fixturePath: "cout-projet-ia/inseeNonUsers.html",
  sha256: "cf1d3405b379570ae74f6a31a2dde0fff728cbdad5237f4e14d19604936f5539",
};

const cout25 = {
  ...anthropic,
  fixturePath: "cout-projet-ia/cout25.html",
  sha256: "246c99f1b93b4da81425d1950e5d06422fc64c7ef092283209336a4266e20902",
};

const cout26 = {
  ...anthropic,
  fixturePath: "cout-projet-ia/cout26.html",
  sha256: "df12b95153da959e0ff5ecada84ecfb7ca677831fed8eae5a4a62b6e5a2a64e9",
};

const cout27 = {
  ...anthropic,
  fixturePath: "cout-projet-ia/cout27.html",
  sha256: "93397d8a895f707214a6fad29790aef5541f402584b3ec969c149324370ecc66",
};

const openaiIt = {
  ...openai,
  fixturePath: "cout-projet-ia/openaiIt.html",
  sha256: "4a4a799da932ad6a768b102db12992b6103d1e72240e82390838cc2e7ac502d4",
};

const openaiMarketing = {
  ...openai,
  fixturePath: "cout-projet-ia/openaiMarketing.html",
  sha256: "784106a7c3627be64f76eef69f1c0bb48c4611bd2d4cb89f28f16e543dfe7a55",
};

const openaiEngineering = {
  ...openai,
  fixturePath: "cout-projet-ia/openaiEngineering.html",
  sha256: "00914057b4d681ccbc627bc5ec0a3485f9bd78f0d14ec0df1eaa2f19c42a4546",
};

const cout29 = {
  ...openai,
  fixturePath: "cout-projet-ia/cout29.html",
  sha256: "52f8ff551ee124e77efa8b96035246b015a7e17d566e7369a33535c36c7ab893",
};

const openaiNewTasks = {
  ...openai,
  fixturePath: "cout-projet-ia/openaiNewTasks.html",
  sha256: "a493b188f15af35aaa323aac3c6f72122ecc7ed1145d0af9b164cad9c90305e1",
};

const cout30 = {
  ...stanfordEconomy,
  fixturePath: "cout-projet-ia/cout30.html",
  sha256: "77a5433497a41b96407181f250fa539aa656d2b528fdb2b4064b4fef8b7b4d59",
};

const deloitte = {
  sourceUrl: "https://www.deloitte.com/global/en/issues/generative-ai/ai-roi-the-paradox-of-rising-investment-and-elusive-returns.html",
  archive: {
    digest: "5575f57593f839aad3ad2acecab4033d08e02eaf063e2137bc56b4ba237e9161",
    capturedAt: "2027-01-01T12:47:30.918986Z",
  },
};

const bpifrance = {
  sourceUrl: "https://presse.bpifrance.fr/bpifrance-dresse-le-bilan-sur-le-deploiement-de-ses-dispositifs-visant-a-developper-lecosysteme-ia-et-soutenir-lappropriation-de-lintelligence-artificielle-par-les-entreprises-francaises",
  archive: {
    digest: "79993546b08f7c2489b893f835a1a053987723f57e311ff770a0ad7babf237e4",
    capturedAt: "2027-01-01T12:47:30.447505Z",
  },
};

const cout02 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout02.html",
  sha256: "f3a9ce8b18f16f056efdf587c98b28fb7dc349c3044f78651133e2206404e8d1",
};

const cout02Horizon = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout02-horizon.html",
  sha256: "db2b6a33765ae79091f8e9a8c6084f958d7878c6a5822727b68214ba8fb48a00",
};

const cout03 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout03.html",
  sha256: "4246194d0b2cc5c94f67b805b03f83555c2b886c58c6f5d72c2704156926f8d2",
};

const cout08 = {
  ...bpifrance,
  fixturePath: "cout-projet-ia/cout08.html",
  sha256: "b987f86d34c5a9f8fa48be9a082c1928e59fc863aa913827b62d9f863e063e60",
};

const cout16 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout16.html",
  sha256: "8710d66b7bc31c8248bd94305cf5025f8899e4f3542655f9c391554c86e7fef9",
};

const cout17And18 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout17-18.html",
  sha256: "714ff728dda6dd0e50bbe7113c958ac893f377c15c4d5e6dbbadca0b0aa00d51",
};

const cout20 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout20.html",
  sha256: "e11d91c56b69737bca32f3d579e1471cc5e8bf7f87529abfa7011dbbde30bee4",
};

const cout21 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout21.html",
  sha256: "df394ebd7b6bc6ed06245a19b130948bde6aacea00f9259ad9deebe4ffa2b806",
};

const cout21Training = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout21-training.html",
  sha256: "7c80f42a318049ebf3ada0d9e78509f462625f144cde8d747dea62b0ff36168e",
};

const cout24 = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout24.html",
  sha256: "189c87bead023537c8d28aae34d2262b3a35b3cc1f7aec477b7761fc12477d91",
};

const cout24Leadership = {
  ...deloitte,
  fixturePath: "cout-projet-ia/cout24-leadership.html",
  sha256: "6c1bbe057540350ac12d3d7cd0c97b105ebf8b85eefd748b172c8e226db90f06",
};

type Evidence = Pick<CitationRule, "sourceUrl" | "archive" | "fixturePath" | "sha256">;

function figure(evidence: Evidence, row: string, key: string, extractor: RegExp, value: CitationRule["value"]): CitationRule {
  return {
    ...evidence,
    dataset: "cout-projet-ia",
    metric: "cout.figure",
    id: row + "-" + key,
    key,
    figureIds: [row],
    extractor,
    value,
  };
}

function wordFigure(
  evidence: Evidence,
  row: string,
  key: string,
  extractor: RegExp,
  sourceText: string,
  value: number,
): CitationRule {
  return {
    ...figure(evidence, row, key, extractor, value),
    sourceTextNormalization: {
      source_text: sourceText,
      normalized_value: value,
      rule: `words-to-number:${sourceText.toLowerCase()}=${value}`,
    },
  };
}

export const coutRules: CitationRule[] = [
  figure(gartnerTable, "cout-01", "spend-2026", /<p>(?:<strong>)?Total AI Spending(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, "2,746"),
  figure(gartnerTable, "cout-01", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-01", "spend-2027", /<p>(?:<strong>)?Total AI Spending(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, "4,050"),
  figure(gartnerTable, "cout-01", "year-2027", /<strong>(2027)<\/strong>/, 2027),
  figure(cout02, "cout-02", "increased", /(\d+) percent of organizations<\/b> increased/, 85),
  figure(cout02, "cout-02", "planned", /(\d+) percent<\/b> plan to increase/, 91),
  figure(cout02Horizon, "cout-02", "year", /to August (\d{4})/, 2026),
  wordFigure(cout03, "cout-03", "leaders", /^(Ninety-five) percent of AI ROI Leaders/, "Ninety-five", 95),
  figure(cout03, "cout-03", "budget-threshold", /more than (\d+) percent of their technology budget/, 10),
  figure(cout04, "cout-04", "investment-growth", /grew fastest at (\d+\.\d+)%/, 127.5),
  figure(cout04, "cout-04", "year", /doubled in (\d+)/, 2025),
  figure(cout04, "cout-04", "genai-growth", /growing more than (\d+)%/, 200),
  figure(cout05, "cout-05", "investment-2025", /USD (\d+\.\d+) billion in 2025/, 123.9),
  figure(cout05, "cout-05", "year-2025", /billion in (2025)/, 2025),
  figure(cout05, "cout-05", "investment-2024", /USD (\d+\.\d+) billion in 2024/, 54.5),
  figure(cout05, "cout-05", "year-2024", /billion in (2024)/, 2024),
  figure(cout06, "cout-06", "paying-all", /(\d+) % utilisent/, 19),
  figure(cout06, "cout-06", "paying-smes", /atteint (\d+) %/, 32),
  figure(cout07, "cout-07", "ceiling", /devis est de ([\d ]+)€/, "10 000"),
  figure(cout07, "cout-07", "net", /est de ([\d ]+)€ HT après/, "6 000"),
  figure(cout07, "cout-07", "grant", /subvention de (\d+)%/, 40),
  figure(cout08, "cout-08", "diagnostics", /^(\d+) Diagnostics Data IA/, 460),
  figure(cout08, "cout-08", "advisory-missions", /et (\d+) missions de conseil stratégique/, 205),
  figure(cout09, "cout-09", "share", /account for (\d+)%/, 59),
  figure(cout09, "cout-09", "year-2027", /total AI spending in (\d+)/, 2027),
  figure(gartnerTable, "cout-09", "spend-2027", /<p>(?:<strong>)?AI Infrastructure(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, "2,397"),
  figure(gartnerTable, "cout-09", "spend-2026", /<p>(?:<strong>)?AI Infrastructure(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, "1,563"),
  figure(gartnerTable, "cout-09", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-10", "spend-2026", /<p>(?:<strong>)?AI Services(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 576),
  figure(gartnerTable, "cout-10", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-10", "spend-2027", /<p>(?:<strong>)?AI Services(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 746),
  figure(gartnerTable, "cout-10", "year-2027", /<strong>(2027)<\/strong>/, 2027),
  figure(cout10, "cout-10", "growth", /services will increase (\d+\.\d+)%/, 29.5),
  figure(gartnerTable, "cout-11", "spend-2026", /<p>(?:<strong>)?AI Software(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 458),
  figure(gartnerTable, "cout-11", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-11", "spend-2027", /<p>(?:<strong>)?AI Software(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 649),
  figure(gartnerTable, "cout-11", "year-2027", /<strong>(2027)<\/strong>/, 2027),
  figure(cout10, "cout-11", "growth", /software is forecast to grow (\d+)%/, 42),
  figure(gartnerTable, "cout-12", "spend-2026", /<p>(?:<strong>)?AI Agents and Assistants(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 30),
  figure(gartnerTable, "cout-12", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-12", "spend-2027", /<p>(?:<strong>)?AI Agents and Assistants(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 67),
  figure(gartnerTable, "cout-12", "year-2027", /<strong>(2027)<\/strong>/, 2027),
  figure(gartnerTable, "cout-13", "spend-2026", /<p>(?:<strong>)?Generative AI Models(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 28),
  figure(gartnerTable, "cout-13", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(gartnerTable, "cout-13", "spend-2027", /<p>(?:<strong>)?Generative AI Models(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?[\d,]+(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 51),
  figure(gartnerTable, "cout-13", "year-2027", /<strong>(2027)<\/strong>/, 2027),
  figure(cout13, "cout-13", "growth", /an increase of (\d+)%/, 82),
  figure(gartnerTable, "cout-14", "spend-2026", /<p>(?:<strong>)?AI Cybersecurity(?:<\/strong>)?<\/p>\n<\/td><td[^>]*><p[^>]*>(?:<strong>)?([\d,]+)/, 51),
  figure(gartnerTable, "cout-14", "ml-2026", /<p>AI Platforms for Data Science and Machine Learning<\/p>\n<\/td><td[^>]*><p[^>]*>(\d+)/, 26),
  figure(gartnerTable, "cout-14", "data-2026", /<p>AI Data<\/p>\n<\/td><td[^>]*><p[^>]*>(\d+)/, 3),
  figure(gartnerTable, "cout-14", "year-2026", /<strong>(2026)<\/strong>/, 2026),
  figure(cout15, "cout-15", "reduction", /(\d+)-fold/, 280),
  figure(cout15, "cout-15", "months", /approximately (\d+) months/, 18),
  figure(cout15, "cout-15", "old-price", /from \$(\d+) per million tokens/, 20),
  figure(cout15, "cout-15", "new-price", /just \$(\d+\.\d+) per million tokens/, 0.07),
  figure(cout16, "cout-16", "hybrid", /(\d+) percent favor a hybrid approach/, 38),
  figure(cout16, "cout-16", "vendor-built", /(\d+) percent lean more heavily on vendor-built solutions/, 32),
  figure(cout16, "cout-16", "internal", /(\d+) percent plan to invest in internal build capabilities/, 24),
  wordFigure(cout17And18, "cout-17", "ai-years-low", /within (two) to four years/, "two", 2),
  wordFigure(cout17And18, "cout-17", "ai-years-high", /within two to (four) years/, "four", 4),
  wordFigure(cout17And18, "cout-17", "it-months-low", /payback period of (seven) to 12 months/, "seven", 7),
  figure(cout17And18, "cout-17", "it-months-high", /payback period of seven to (\d+) months/, 12),
  wordFigure(cout17And18, "cout-18", "payback", /Only (six) percent reported payback in under a year/, "six", 6),
  figure(cout17And18, "cout-18", "top-projects", /most successful projects, just (\d+) percent saw returns/, 13),
  figure(cout20, "cout-20", "revenue", /revenue growth opportunities” \((\d+)%\)/, 49),
  figure(cout20, "cout-20", "business-model", /business model reimagination” \((\d+)%\)/, 45),
  figure(cout21, "cout-21", "frameworks", /^(\d+) percent of AI ROI Leaders explicitly use different frameworks/, 85),
  figure(cout21Training, "cout-21", "training", /(\d+) percent mandate AI training/, 40),
  figure(cout06, "cout-22", "positive-all", /(\d+) % considèrent/, 68),
  figure(cout06, "cout-22", "positive-paying", /(\d+)% pour les utilisateurs/, 85),
  figure(cout23, "cout-23", "users", /(\d+) % évoquent des coûts trop élevés/, 33),
  figure(inseeNonUsers, "cout-23", "non-users", />40<\/td>\s*<td class="nombre total ">(\d+)<\/td>/, 32),
  wordFigure(cout24, "cout-24", "barrier", /^(One in four) cite inadequate infrastructure and data/, "One in four", 25),
  wordFigure(cout24Leadership, "cout-24", "ceo", /In (ten) percent of organizations, the CEO is the primary leader/, "ten", 10),
  figure(cout25, "cout-25", "cost", /cost \$(\d+) in human labor/, 55),
  figure(cout25, "cout-25", "hours", /take people (\d+\.\d+) hours/, 1.4),
  figure(cout25, "cout-25", "time-reduction", /task completion time by (\d+)%/, 80),
  figure(cout26, "cout-26", "growth", /labor productivity of (\d+\.\d+)%/, 1.8),
  figure(cout26, "cout-26", "years", /Assuming (\d+) years/, 10),
  figure(cout27, "cout-27", "healthcare", /completed (\d+)%/, 90),
  figure(cout27, "cout-27", "hardware", /time savings of (\d+)%/, 56),
  figure(openaiIt, "cout-28", "it", /(\d+)% of/, 87),
  figure(openaiMarketing, "cout-28", "marketing", /(\d+)% of/, 85),
  figure(openaiEngineering, "cout-28", "engineering", /(\d+)% of/, 73),
  figure(cout29, "cout-29", "min-minutes", /attribute (\d+)–\d+ minutes/, 40),
  figure(cout29, "cout-29", "max-minutes", /attribute \d+–(\d+) minutes/, 60),
  figure(openaiNewTasks, "cout-29", "new-tasks", /(\d+)% of workers/, 75),
  figure(cout30, "cout-30", "support-low", /gains of (\d+)%/, 14),
  figure(cout30, "cout-30", "support-high", /to (\d+)% in customer support/, 15),
  figure(cout30, "cout-30", "software", /(\d+)% in software/, 26),
  figure(cout30, "cout-30", "marketing", /(\d+)% in marketing/, 50),
];
