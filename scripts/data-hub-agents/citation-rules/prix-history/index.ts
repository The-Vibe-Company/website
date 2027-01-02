import type { CitationRule } from "../../citations";

type PricePair = [
  figureId: string,
  input: number,
  output: number,
  inputPosition?: number,
  outputPosition?: number,
  format?: "usd-suffix" | "eur",
];

// Each fixture is the entire passage. Count USD amounts from 1, skipping
// labels like "$/million". Positions distinguish cached, old and tiered rates.
function amountAt(position: number) {
  const before = String.raw`(?:[^$]|\$(?!\d))*`;
  return new RegExp(String.raw`^(?:${before}\$(?=\d)){${position - 1}}${before}\$(\d+(?:\.\d+)?)`);
}

// These Mistral tables put the currency symbol after the amount.
function suffixAmount(position: number, symbol: string) {
  return new RegExp(String.raw`^(?:[^${symbol}]*${symbol}){${position - 1}}[^${symbol}]*?(\d+(?:\.\d+)?)${symbol}`);
}

function prices(
  file: string,
  sha256: string,
  sourceUrl: string,
  digest: string,
  capturedAt: string,
  ...pairs: PricePair[]
): CitationRule[] {
  return pairs.flatMap(([key, input, output, inputPosition = 1, outputPosition = 2, format]) => {
    const currency = format === "eur" ? "eur" : "usd";
    const suffix = currency === "eur" ? "-eur" : "";
    const extract = (position: number) => format
      ? suffixAmount(position, currency === "eur" ? "€" : "\\$")
      : amountAt(position);
    const common = {
      dataset: "prix-modeles-ia",
      key,
      figureIds: [key],
      sourceUrl,
      archive: { digest, capturedAt },
      fixturePath: "prix-history/" + file,
      sha256,
    };
    return [
      {
        ...common,
        id: key + "-input" + suffix,
        metric: "pricing.input_" + currency,
        extractor: extract(inputPosition),
        value: input,
      },
      {
        ...common,
        id: key + "-output" + suffix,
        metric: "pricing.output_" + currency,
        extractor: extract(outputPosition),
        value: output,
      },
    ];
  });
}

export const historyRules: CitationRule[] = [
  // Mistral 5 Flash
  ...prices(
    "prix-42.html",
    "2a88f0b62efe387257078dca5e2c220e3d4ca98fa1fc41553c702a041c9ea89f",
    "https://mistral.ai/news/mistral-5/",
    "5cb3cda930a6c539d6bada54389bd8a89d9bfc7375f0bbe29b2bdb623ba1aa60",
    "2027-01-01T12:47:18.612080Z",
    ["prix-42", 0.21, 0.6, 1, 3],
  ),
  // gpt-4o (2024-08-06)
  ...prices(
    "prix-hist-10.html",
    "be570e95cf4ef9ca8f7dc790b359214e4517840ff6e1a0a098fe83a1bb9230ae",
    "https://openai.com/index/introducing-structured-outputs-in-the-api/",
    "f5e176156c2ea767ba68c0358d167c050e468b19dcffb1337989712059259561",
    "2027-01-01T12:47:39.024052Z",
    ["prix-hist-10", 2.5, 10],
  ),
  // o1-preview
  ...prices(
    "prix-hist-11.html",
    "99f96ea4996bc786d25838d8de66d4daf6762ebe6a69a56dc03e806abdc430d5",
    "https://openai.com/index/api-prompt-caching/",
    "bc6536c64758f0447ec9a3b4658ecf503fc877d657c12a6a06311a6dcfe44149",
    "2027-01-01T12:47:43.471641Z",
    ["prix-hist-11", 15, 60, 1, 3],
  ),
  // o1-mini
  ...prices(
    "prix-hist-12.html",
    "7c7a0e785ee39ea981182bdbe201b3b52950207da79cc14286138750a5fd313e",
    "https://openai.com/index/api-prompt-caching/",
    "bc6536c64758f0447ec9a3b4658ecf503fc877d657c12a6a06311a6dcfe44149",
    "2027-01-01T12:47:43.471641Z",
    ["prix-hist-12", 3, 12, 1, 3],
  ),
  // gpt-4.1
  ...prices(
    "prix-hist-13.html",
    "9905f87a9535cb9d5f60252b388a42fc244b733bb6d88213d8f9d86f0570862b",
    "https://openai.com/index/gpt-4-1/",
    "acdfa7abc82b713f92c617fa07964acc4b4a0882c90568c2195075618bfb1f96",
    "2027-01-01T12:47:45.912989Z",
    ["prix-hist-13", 2, 8, 1, 3],
  ),
  // gpt-4.1-nano
  ...prices(
    "prix-hist-14.html",
    "359530c1489ee3be0781049a991f48622efbfdc096c64e74c813e3948cce77b8",
    "https://openai.com/index/gpt-4-1/",
    "acdfa7abc82b713f92c617fa07964acc4b4a0882c90568c2195075618bfb1f96",
    "2027-01-01T12:47:45.912989Z",
    ["prix-hist-14", 0.1, 0.4, 1, 3],
  ),
  // gpt-5
  ...prices(
    "prix-hist-15.html",
    "38ef47643e2f8c606db5f2cc64113297835e88e6ce1f5958c01750a92afc2df6",
    "https://openai.com/index/introducing-gpt-5-for-developers/",
    "986c4043d7b6757e17c1a6bd8c8726026fd751ae549bce23d3714628c8513399",
    "2027-01-01T12:47:48.376470Z",
    ["prix-hist-15", 1.25, 10],
  ),
  // gpt-5.6
  ...prices(
    "prix-hist-16.html",
    "bd1c959e803532ae771390fa8170adb9df75b1f032534b178e61c2c21c59d419",
    "https://openai.com/index/gpt-5-6/",
    "129dd24915df86feb50b10cbd0e61d2ee48324b1525b777a306a9747d7ea1a98",
    "2027-01-01T12:47:49.207409Z",
    ["prix-hist-16", 5, 30],
  ),
  // Claude 3 Opus
  ...prices(
    "prix-hist-17.html",
    "6a4f5620c293951eb1a227a61c762e1629abf179ecc303913835f382207fc58e",
    "https://www.anthropic.com/news/claude-3-family",
    "5b0ec1a61fe55bfd28349a343fc22a942cb5e7d954365f045ccd66ede6285be0",
    "2027-01-01T12:47:24.738228Z",
    ["prix-hist-17", 15, 75],
  ),
  // Claude 3 Sonnet
  ...prices(
    "prix-hist-18.html",
    "c1be9d0ac4b39d5bc42b80b5a04465ce8d80fe07e9b908edaad380bb6319a2ba",
    "https://www.anthropic.com/news/claude-3-family",
    "5b0ec1a61fe55bfd28349a343fc22a942cb5e7d954365f045ccd66ede6285be0",
    "2027-01-01T12:47:24.738228Z",
    ["prix-hist-18", 3, 15],
  ),
  // Claude 3 Haiku
  ...prices(
    "prix-hist-19.html",
    "375683623faa95d12a16b5b6f0e8adb7c541409c23814ad498c95dc8f72cd274",
    "https://www.anthropic.com/news/claude-3-family",
    "5b0ec1a61fe55bfd28349a343fc22a942cb5e7d954365f045ccd66ede6285be0",
    "2027-01-01T12:47:24.738228Z",
    ["prix-hist-19", 0.25, 1.25],
  ),
  // Claude 3.5 Sonnet
  ...prices(
    "prix-hist-20.html",
    "cd1717e9ac7b65cc329774c62ee2d1e63fc5f2a5d7bbfa0c476be49132e19d7c",
    "https://www.anthropic.com/news/claude-3-5-sonnet",
    "a0792814ac8e449d4b752eb5b8362cb51e188be9cdaeca0c06302ce4acbbf004",
    "2027-01-01T12:47:26.566045Z",
    ["prix-hist-20", 3, 15],
  ),
  // Claude 3.5 Haiku
  ...prices(
    "prix-hist-21.html",
    "746d2d4ba1b07d39627b30f0450954e830bbc9dee35309e2ac0b1b71671d2a73",
    "https://www.anthropic.com/news/3-5-models-and-computer-use",
    "2d2ba24ef573e9454332c37155dc854d7d51f61a297dab6e9517db917da47af1",
    "2027-01-01T12:47:28.732446Z",
    ["prix-hist-21", 0.8, 4],
  ),
  // Claude 3.7 Sonnet
  ...prices(
    "prix-hist-22.html",
    "334b789e79353b5e9693159c874b914698a9ffb7c915d502e21182f3c3d160f3",
    "https://www.anthropic.com/news/claude-3-7-sonnet",
    "237439a7ac2566e6e57bf58010059e5ae863fd1a1b4b2bdeb1f5d228b9ccf06b",
    "2027-01-01T12:47:30.652833Z",
    ["prix-hist-22", 3, 15],
  ),
  // Claude Opus 4
  ...prices(
    "prix-hist-23.html",
    "31f32ade500eb700a09872318baf22ca4a7c7c76665f0b574c5896334fb5e80e",
    "https://www.anthropic.com/news/claude-4",
    "6ae3102d3c38c666a390df61a2eb880208bace23bbf50bfad565e84134ae2189",
    "2027-01-01T12:47:32.690431Z",
    ["prix-hist-23", 15, 75],
  ),
  // Claude Sonnet 4
  ...prices(
    "prix-hist-24.html",
    "7f66eef3d78de405f588b0cbc398f539fb942fc81600cb5606b8914e15585a2c",
    "https://www.anthropic.com/news/claude-4",
    "6ae3102d3c38c666a390df61a2eb880208bace23bbf50bfad565e84134ae2189",
    "2027-01-01T12:47:32.690431Z",
    ["prix-hist-24", 3, 15],
  ),
  // Claude Sonnet 4.5
  ...prices(
    "prix-hist-25.html",
    "1f457dbdaf181770fb575721f771b7ede7db979a807a234ac2a97c5a07d2981c",
    "https://www.anthropic.com/news/claude-sonnet-4-5",
    "2db46fc8e5d8bde271323dbc2947cf2eb6d089dcf54913bff49e51055c9ba9b4",
    "2027-01-01T12:47:34.591827Z",
    ["prix-hist-25", 3, 15],
  ),
  // Claude Haiku 4.5
  ...prices(
    "prix-hist-26.html",
    "df5dd0f96903bd2b3e647d845eba6db4c4fe4ac6d0df9d37c2755ab03bdc0194",
    "https://www.anthropic.com/news/claude-haiku-4-5",
    "a3c9949b06ab7aa3ad4af05b7c6988e1ff355b5e675363f97f5af5c514f24f45",
    "2027-01-01T12:47:36.634387Z",
    ["prix-hist-26", 1, 5],
  ),
  // Claude Opus 4.5
  ...prices(
    "prix-hist-27.html",
    "b7440ef60db74a8a4b72a24111628a367b0b6080cff497c91399f4ac2dcfbe29",
    "https://www.anthropic.com/news/claude-opus-4-5",
    "5191212aca12da592f84d49782204654a9afbad9dcb4fb25dfb8578d78df5430",
    "2027-01-01T12:47:38.598295Z",
    ["prix-hist-27", 5, 25],
  ),
  // Claude Fable 5
  ...prices(
    "prix-hist-28.html",
    "25d3258c8e44fee36f4624e17f9b651f9373ef287acd0db06a6acd1dc085e42c",
    "https://platform.claude.com/docs/en/about-claude/pricing",
    "3190a0a402cd56cbe3f7e052485716d55fc58bb20adae1ca1afc747aa7c8f5dd",
    "2027-01-01T12:47:36.275044Z",
    ["prix-hist-28", 10, 50],
  ),
  // Claude Sonnet 5
  ...prices(
    "prix-hist-29.html",
    "7b1f0efe54a76810fc9632cf7ef968d31fc8b63b8b5feb82d851f32ff04f7d30",
    "https://platform.claude.com/docs/en/about-claude/pricing",
    "3190a0a402cd56cbe3f7e052485716d55fc58bb20adae1ca1afc747aa7c8f5dd",
    "2027-01-01T12:47:36.275044Z",
    ["prix-hist-29", 2, 10],
  ),
  // Gemini 1.5 Flash
  ...prices(
    "prix-hist-30.html",
    "cc35fa397e9caad0273cf5b3a90c1675f9dff95865de5663f9c111f9fa852f5b",
    "https://developers.googleblog.com/gemini-15-flash-updates-google-ai-studio-gemini-api/",
    "842c4a29346eb1dc4872df705236bdd9c063dee80917e2873cca4ed516c07bc2",
    "2027-01-01T12:47:21.406754Z",
    ["prix-hist-30", 0.075, 0.3],
  ),
  // Gemini 2.5 Pro
  ...prices(
    "prix-hist-32.html",
    "af6aad8d1106020a1adce9916cf4f9ba9522d04d7d94d34f88463755eb0a3c04",
    "https://cloud.google.com/gemini-enterprise-agent-platform/generative-ai/pricing",
    "98dcec798dde62b1ce43f48ff9410bff6bfe95fdd1f3dd716fd705d5f92f21f2",
    "2027-01-01T12:50:30.503059Z",
    ["prix-hist-32", 1.25, 10, 1, 5],
  ),
  // Gemini 2.5 Flash
  ...prices(
    "prix-hist-33.html",
    "1ea2a274a3f7869e2cb676d4429063d25d9dca42278c94ad8eef78ff722430f3",
    "https://developers.googleblog.com/gemini-2-5-thinking-model-updates/",
    "8065a4559cb5ec3944d45904afe0ed71d086336a1dd0240dee8acabe8bc10125",
    "2027-01-01T12:47:25.526424Z",
    ["prix-hist-33", 0.3, 2.5, 1, 3],
  ),
  // Gemini 3 Flash
  ...prices(
    "prix-hist-34.html",
    "ac6da9ce19f90e0cf880c9ca9eba86342fb5ff47ec7c3bfccec5e3b439098cd3",
    "https://blog.google/products-and-platforms/products/gemini/gemini-3-flash/",
    "8ddfdf03a2764234ee5f40a0fcb73012ecc6f0b07e16969399de853529d5fccd",
    "2027-01-01T12:47:20.742789Z",
    ["prix-hist-34", 0.5, 3],
  ),
  // Mistral Large 2
  ...prices(
    "prix-hist-38.html",
    "93af246e61d96a0424abf82a6253d81209c88531332d1316dff459e42637acc6",
    "https://mistral.ai/news/september-24-release",
    "2980bcee0c1186a2b5ad7315cc2a2df0d1281cd37ef4303e7f3cc671c73344c1",
    "2027-01-01T12:47:25.064112Z",
    ["prix-hist-38", 2, 6, 1, 3],
    ["prix-hist-35", 3, 9, 2, 4],
  ),
  // Mistral Small
  ...prices(
    "prix-hist-39.html",
    "40e8b0bc6e04f44d96719c4e2d7cfbbba5af0d6a68497e8c6c683690a4b987dc",
    "https://mistral.ai/news/september-24-release",
    "2980bcee0c1186a2b5ad7315cc2a2df0d1281cd37ef4303e7f3cc671c73344c1",
    "2027-01-01T12:47:25.064112Z",
    ["prix-hist-39", 0.2, 0.6, 1, 3],
    ["prix-hist-36", 1, 3, 2, 4],
  ),
  // Mistral Nemo
  ...prices(
    "prix-hist-40.html",
    "b1dc76e6873f5b3574e2fd692bf5674e5cada6644a483a3a20eefe2b84cca2c9",
    "https://mistral.ai/news/september-24-release",
    "2980bcee0c1186a2b5ad7315cc2a2df0d1281cd37ef4303e7f3cc671c73344c1",
    "2027-01-01T12:47:25.064112Z",
    ["prix-hist-40", 0.15, 0.15, 1, 3],
    ["prix-hist-37", 0.3, 0.3, 2, 4],
  ),
  // Mistral Medium 3
  ...prices(
    "prix-hist-41.html",
    "950ae47b11423be3eddecf075cfc52dd79e421a3b3eb44ab892408517e407943",
    "https://mistral.ai/news/mistral-medium-3",
    "96adfcd3a73203c156f2ca1637cac8fa55be294fbd789c4f645eab5455f67969",
    "2027-01-01T12:47:26.919262Z",
    ["prix-hist-41", 0.4, 2],
  ),
  // Mistral Small 4
  ...prices(
    "prix-hist-42.html",
    "712587defc2d2c6b4ee4461374f24e5c89ccecca08a76416b72c5c6f6c7a7fd7",
    "https://mistral.ai/news/mistral-small-4/",
    "de52f84be3a659b78183239384a943529cb373ba2cc9351348bd196709708739",
    "2027-01-01T12:47:28.518807Z",
    ["prix-hist-42", 0.15, 0.6],
  ),
  // Mistral Large 4
  ...prices(
    "prix-hist-43.html",
    "a2504345a6da9e9f9d93a9e38bdb612ceec5732dc3e1b6aaa8ca2d81d112750a",
    "https://mistral.ai/news/mistral-large-4/",
    "acb5bd2bd81f226ffda9c1e1407e802fca7117ee526c409801f2762edc23dc67",
    "2027-01-01T12:47:16.702417Z",
    ["prix-hist-43", 0.7, 2.1, 1, 3],
  ),
  // DeepSeek-R1
  ...prices(
    "prix-hist-45.html",
    "a3240740deb2099bd4190cbae8b2cba0a3dd095a35c87cd8780dd838aab91746",
    "https://api-docs.deepseek.com/news/news250120/",
    "523225e7e3ff78327be614217727bcfb8267d10aacd2d8e7a27b9cde65e97411",
    "2027-01-01T12:47:26.408187Z",
    ["prix-hist-45", 0.55, 2.19],
  ),
  // DeepSeek-V3
  ...prices(
    "prix-hist-46.html",
    "18463ad050f8c587cb8e4ae64a8c94d1b1bb196687b02b42837437e3a3fac268",
    "https://api-docs.deepseek.com/news/news1226/",
    "5bd33cb5626ee3fcaadbeffd1be58e42e5bc11e88cc9025eff11a33966e64bf0",
    "2027-01-01T12:47:28.398211Z",
    ["prix-hist-46", 0.27, 1.1, 1, 3],
  ),
  // Grok-2 (grok-2-1212)
  ...prices(
    "prix-hist-47.html",
    "1b7a573c60d389da217a7c85025f24095696e118dd542a916c68d6803a1daa7f",
    "https://arquivo.pt/wayback/20241222215913id_/https://x.ai/blog/grok-1212",
    "44815f52f5b01ffaa3aefdb916c6e6abe8eac21631ae1d8760eef99b43f53cb3",
    "2027-01-01T13:01:38.403119Z",
    ["prix-hist-47", 2, 10],
  ),
  // Grok 4.6
  ...prices(
    "prix-hist-48.html",
    "827ddb99884b1425940697155f2477723ee77038d3794e41cd59c7690716587a",
    "https://x.ai/news/grok-4-6",
    "d228eb516810594ca9d30161fe3f3b3b40905b876b9ba7538382982d42681ef2",
    "2027-01-01T12:47:16.988455Z",
    ["prix-hist-48", 2, 6],
  ),
  // moonshot-v1-8k
  ...prices(
    "prix-hist-49.html",
    "01fd8fdb161fe55284e83a14361e4e127e232aa244e7040ee3ac2b90bea514d1",
    "https://archive.ph/2026.03.25-163539/https://platform.moonshot.ai/docs/pricing/chat",
    "477c75fd382985b829344209020bb8b004ec93fc8124a85a0716143d474d7efc",
    "2026-03-25T16:35:39Z",
    ["prix-hist-49", 0.2, 2],
  ),
  // moonshot-v1-32k
  ...prices(
    "prix-hist-50.html",
    "a4d220a7b210799105c8eb58d767b403c89c833391fd97c250facabbe2a64736",
    "https://archive.ph/2026.03.25-163539/https://platform.moonshot.ai/docs/pricing/chat",
    "477c75fd382985b829344209020bb8b004ec93fc8124a85a0716143d474d7efc",
    "2026-03-25T16:35:39Z",
    ["prix-hist-50", 1, 3],
  ),
  // kimi-k2-0905-preview
  ...prices(
    "prix-hist-51.html",
    "c1f4787d30773387a575f94e0cebf23393ed61742db470b92c09011ebf176060",
    "https://archive.ph/2026.03.25-163539/https://platform.moonshot.ai/docs/pricing/chat",
    "477c75fd382985b829344209020bb8b004ec93fc8124a85a0716143d474d7efc",
    "2026-03-25T16:35:39Z",
    ["prix-hist-51", 0.6, 2.5, 2, 3],
  ),
  // MiniMax-Text-01
  ...prices(
    "prix-hist-52.html",
    "4e7cecb8231d0c17db0cd1fb2bb0c82e809b8cc4634a2ea66e877151933c65e8",
    "https://www.minimax.io/news/minimax-01-series-2",
    "affdc8fd17e790dcd8428a241a9b72a1d013f659207db074a5c7708b2ad46250",
    "2027-01-01T12:47:38.343595Z",
    ["prix-hist-52", 0.2, 1.1],
  ),
  // MiniMax-M1
  ...prices(
    "prix-hist-53.html",
    "6552097b5548d39d9785958254988ffdccbcd9712e40d095dee5c8585f184f4a",
    "https://web.archive.org/web/20260413211724id_/https://platform.minimax.io/docs/faq/history-modelinfo",
    "26014dd51b94747d0f425cae8b8dc6d3e58ee584be138d6e94f444dd5ae56a10",
    "2027-01-01T13:01:48.792335Z",
    ["prix-hist-53", 0.4, 2.2, 1, 3],
  ),
  // MiniMax-M2
  ...prices(
    "prix-hist-54.html",
    "63a2dc87badd582beddbda4f2540295f06ed700f2213b475880b0cf88ba95308",
    "https://arquivo.pt/wayback/20251229072316id_/https://www.minimax.io/news/minimax-m2",
    "231d5f41283be0a39cf722717f4020a017ba5078de4e39da5bf7706185cfede5",
    "2027-01-01T13:01:51.196286Z",
    ["prix-hist-54", 0.3, 1.2],
  ),
  // MiniMax-M3
  ...prices(
    "prix-hist-55.html",
    "9b708881115f4f069ba6757194bef88675e45bfb3233225ec8050d45e7ce48da",
    "https://platform.minimax.io/docs/pricing/overview",
    "dbf393d9eefa9c71c474307a20d09d63e3eaa88844fefc1259d8d839d3ab368f",
    "2027-01-01T12:47:37.483751Z",
    ["prix-hist-55", 0.3, 1.2, 2, 4],
  ),
  // 1.0 Pro
  ...prices(
    "prix-hist-61.html",
    "76885e84407a70391eda35188a6bef94c0167d76fd5a4073b075b2d229ff0bca",
    "https://archive.ph/2024.04.02-045500/https://ai.google.dev/pricing",
    "e9a5bb40f12450e96fa6e0128aeaefc1025461ffc80eaaa0f3f5e3a443e291da",
    "2024-04-02T04:55:00Z",
    ["prix-hist-61", 0.5, 1.5],
  ),
  // 1.5 Pro
  ...prices(
    "prix-hist-62.html",
    "f80a580b20dcb3bc64a7179e7d7ad12c8629535de40f7c4f6f68157b1bdf63f1",
    "https://archive.ph/2024.04.02-045500/https://ai.google.dev/pricing",
    "e9a5bb40f12450e96fa6e0128aeaefc1025461ffc80eaaa0f3f5e3a443e291da",
    "2024-04-02T04:55:00Z",
    ["prix-hist-62", 7, 21],
  ),
  // 1.5 Pro
  ...prices(
    "prix-hist-63.html",
    "79de3d256da2c95c7397202914a71ce548d21a85a5cc5a6ac03cccda65f778da",
    "https://archive.ph/2024.05.14-202426/https://ai.google.dev/pricing",
    "a45c5f02a4abe7cb910f38450387e4fa2fab5bcdef46a4330008f8759ede0e28",
    "2024-05-14T20:24:26Z",
    ["prix-hist-63", 3.5, 10.5, 1, 6],
  ),
  // 1.5 Flash
  ...prices(
    "prix-hist-64.html",
    "15fc53649d47b6bcc18dbff4e32cdbf88d1e2bd9bbe20ece1cf5f136416953e0",
    "https://archive.ph/2024.05.14-202426/https://ai.google.dev/pricing",
    "a45c5f02a4abe7cb910f38450387e4fa2fab5bcdef46a4330008f8759ede0e28",
    "2024-05-14T20:24:26Z",
    ["prix-hist-64", 0.35, 0.53, 1, 3],
  ),
  // Gemini 1.5 Flash (avant baisse du 12 août)
  ...prices(
    "prix-hist-65.html",
    "c611d4ee0fe7928f70b82a57bf92b1fa3b2b7c93cffdcf9f92f4f40d87629770",
    "https://arquivo.pt/wayback/20240809074540id_/https://ai.google.dev/pricing",
    "a2a8689ace7f960b4c905c044253b59c94aff1a1b13d0c6cd0ca110b9ea698ba",
    "2027-01-01T13:01:24.703225Z",
    ["prix-hist-65", 0.35, 1.05, 1, 10],
  ),
  // Gemini 1.5 Pro (après baisse)
  ...prices(
    "prix-hist-66.html",
    "3f4397015c419090edfcd46c13e17da342bafa044f29f4f16216f7b98d6da0a4",
    "https://arquivo.pt/wayback/20241014222419id_/https://ai.google.dev/pricing",
    "826493862f8b020e3f2daf76b82fae0d863f767caef939668d533a4a305a3dc0",
    "2027-01-01T13:01:27.012234Z",
    ["prix-hist-66", 1.25, 5],
  ),
  // Gemini 3 Pro Preview
  ...prices(
    "prix-hist-67.html",
    "c7e95bedf0debbd800fa19af956325d6b6449be41d74bdbbca719ae7b1832a7a",
    "https://arquivo.pt/wayback/20251206141435id_/https://ai.google.dev/gemini-api/docs/pricing",
    "5690e8b87cdba797cf5c2c9a6118b8e7a0ceb1dc4b40700938d308447f1b6e7f",
    "2027-01-01T13:01:29.361735Z",
    ["prix-hist-67", 2, 12, 1, 3],
  ),
  // mistral-large-latest
  ...prices(
    "prix-hist-68.html",
    "5343ca5c2c1ead472f73e00f17b66d64119f7effbf7df68e8a8a66e480bea0d6",
    "https://archive.ph/2024.04.02-200912/https://docs.mistral.ai/platform/pricing/",
    "e190c642f09f93de930c14c01226a74287c0ffe5cabc4886dd3651eab583e840",
    "2024-04-02T20:09:12Z",
    ["prix-hist-68", 8, 24, 1, 2, "usd-suffix"],
    ["prix-hist-68", 7.3, 22, 1, 2, "eur"],
  ),
  // mistral-large-2402
  ...prices(
    "prix-hist-69.html",
    "f1a073620d52004a58e009b5adc6a0d336843ebe6aeff97358bec3651fc688d3",
    "https://archive.ph/2024.06.05-210835/https://mistral.ai/technology/",
    "ef6f32770777fcec3f561ef4607eb2cc9757e7e7b2221e7adc6eb003d2bf8d0d",
    "2024-06-05T21:08:35Z",
    ["prix-hist-69", 4, 12],
  ),
  // mistral-large-2402
  ...prices(
    "prix-hist-69-eur.html",
    "e3f82b47c1478f411647bcac925ee2525920710a98a50ff80037d16ad4728a98",
    "https://archive.ph/2024.06.05-210835/https://mistral.ai/technology/",
    "ef6f32770777fcec3f561ef4607eb2cc9757e7e7b2221e7adc6eb003d2bf8d0d",
    "2024-06-05T21:08:35Z",
    ["prix-hist-69", 3.8, 11.3, 1, 2, "eur"],
  ),
  // DeepSeek-V3.2-Exp
  ...prices(
    "prix-hist-70.html",
    "bcf3e5829122b4deb1e3c68b8cb2bcfca795f22e1bfec32568ae8aa6a5c94183",
    "https://arquivo.pt/wayback/20250930183344id_/https://api-docs.deepseek.com/quick_start/pricing",
    "575eb857bb0669e52b466b15b74f3538daf74bdeb08dee13e023d354de66e7f3",
    "2027-01-01T13:01:36.042378Z",
    ["prix-hist-70", 0.28, 0.42],
  ),
  // Grok 3
  ...prices(
    "prix-hist-71.html",
    "d9a6242d9afa6df752657547772bc8ce288abce8e3962fd9d7a2fa98afe02873",
    "https://arquivo.pt/wayback/20250906164456id_/https://docs.x.ai/docs/models",
    "b0f13ff0b8f600348d94e322e69cd2a5194ca6390c39cacb0ea2f450d2dbb5a9",
    "2027-01-01T13:01:40.763996Z",
    ["prix-hist-71", 3, 15],
  ),
  // Grok 4 (grok-4-0709)
  ...prices(
    "prix-hist-72.html",
    "570b0ea74a0658589d8ffd089a9cdc6b62ce4dc6fd2ae3bdc9af0b547703b1e4",
    "https://arquivo.pt/wayback/20250906164204id_/https://docs.x.ai/docs/models/grok-4-0709",
    "6548482ab1531f731c39e9c063243ff94cc80fb21da64da132283d2675d09fe8",
    "2027-01-01T13:01:43.177686Z",
    ["prix-hist-72", 3, 15, 1, 3],
  ),
];
