import type { CitationRule } from "../citations";

type Evidence = Pick<CitationRule, "sourceUrl" | "archive" | "fixturePath" | "sha256"> & {
  archive_url?: string;
};
type Field = [key: string, metric: string, extractor: RegExp, value: string | number];

function cite(figureId: string, evidence: Evidence, fields: Field[]): (CitationRule & Pick<Evidence, "archive_url">)[] {
  return fields.map(([field, metric, extractor, value]) => ({
    ...evidence,
    id: `open-weight-${figureId}-${field}`,
    dataset: "modeles-open-weight",
    metric,
    key: `${figureId}.${field}`,
    figureIds: [figureId],
    extractor,
    value,
  }));
}

// Parts of a figure use independent rules so a second number cannot pass as the first.
export const openWeightRules = [
  ...cite("ow-05", {
    sourceUrl: "https://api-docs.deepseek.com/news/news260910/",
    archive: {
      digest: "8cba5217e030585f07efccd68eefb105f0f35da08531a8d01d501231662dc070",
      capturedAt: "2027-01-01T12:47:18.453359Z",
    },
    archive_url: "https://web.archive.org/web/20261220164914/https://api-docs.deepseek.com/news/news260910/",
    fixturePath: "modeles-open-weight-ow-05.txt",
    sha256: "265ee59e803432df33d7e5796df6c2744e345bb7abe235b1c9b16a9a1368f8c0",
  }, [
    ["active-input", "models.active_input_parameters", /just (\d+)B active parameters for input/, 8],
  ]),
  ...cite("ow-11", {
    sourceUrl: "https://huggingface.co/google/gemma-4-31B-it/raw/main/README.md",
    archive: {
      digest: "e209f5c435b1e66055bd6d7c29185103ae8d2027a03a96b359335154f206b82b",
      capturedAt: "2027-01-01T12:47:18.500737Z",
    },
    archive_url: "https://web.archive.org/web/20260513031635/https://huggingface.co/google/gemma-4-31B-it/raw/main/README.md",
    fixturePath: "modeles-open-weight-ow-11.txt",
    sha256: "40c97315c93bd4c301a97da7d802d5f6cbecbc4a1fbd66399bd4ce58704e2630",
  }, [
    ["dense", "models.total_parameters", /\*\*Total Parameters\*\* \|[^\n]+\| ([\d.]+)B \|$/, 30.7],
  ]),
  ...cite("ow-11", {
    sourceUrl: "https://huggingface.co/google/gemma-4-31B-it/raw/main/README.md",
    archive: {
      digest: "e209f5c435b1e66055bd6d7c29185103ae8d2027a03a96b359335154f206b82b",
      capturedAt: "2027-01-01T12:47:18.500737Z",
    },
    archive_url: "https://web.archive.org/web/20260513031635/https://huggingface.co/google/gemma-4-31B-it/raw/main/README.md",
    fixturePath: "modeles-open-weight-ow-11-moe.txt",
    sha256: "c06dd1b8b33688e93115d9f5653fae3194fd5df16494efc4079500a164c68aad",
  }, [
    ["moe", "models.total_parameters", /\*\*Total Parameters\*\* \| ([\d.]+)B \|\n/, 25.2],
    ["active", "models.active_parameters", /\*\*Active Parameters\*\* \| ([\d.]+)B \|/, 3.8],
  ]),
  ...cite("ow-12", {
    sourceUrl: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/raw/main/README.md",
    archive: {
      digest: "7bbd2351cfab0b658fa449b00d7a8c6b776484cf4dcd7cafc08924a972945263",
      capturedAt: "2027-01-01T12:47:22.550655Z",
    },
    archive_url: "https://web.archive.org/web/20261223162126/https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/raw/main/README.md",
    fixturePath: "modeles-open-weight-ow-12.txt",
    sha256: "9b13046b10a87f6690e7b93569e4412ae45f0915ff75ec452539dad497556110",
  }, [
    ["flash-license", "models.license", /licensed under the \[(MIT License)\]/, "MIT License"],
  ]),
  ...cite("ow-12", {
    sourceUrl: "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/raw/main/README.md",
    archive: {
      digest: "c4d714818a4d3333542edc7d38ea065825a0cf7aa8fea3605bbd1d1c18e4a610",
      capturedAt: "2027-01-02T12:31:27.941000Z",
    },
    fixturePath: "modeles-open-weight-ow-12-v4-pro.txt",
    sha256: "9b13046b10a87f6690e7b93569e4412ae45f0915ff75ec452539dad497556110",
  }, [
    ["v4-pro-license", "models.license", /licensed under the \[(MIT License)\]/, "MIT License"],
  ]),
  ...cite("ow-12", {
    sourceUrl: "https://huggingface.co/deepseek-ai/DeepSeek-R1/raw/main/README.md",
    archive: {
      digest: "d26d26ddb518fee60c6c6bf7a708bd751b1619d93a4944f188143693d956c77f",
      capturedAt: "2027-01-02T12:31:27.864000Z",
    },
    fixturePath: "modeles-open-weight-ow-12-r1.txt",
    sha256: "de98519e71f853363642dee75e62dd30ba7411ef912b00c883f09370f910cbe8",
  }, [
    ["r1-license", "models.license", /licensed under the \[(MIT License)\]/, "MIT License"],
  ]),
  ...cite("ow-13", {
    sourceUrl: "https://huggingface.co/Qwen/Qwen4-35B-A3B/raw/main/README.md",
    archive: {
      digest: "eed00fb5a379276532f6441312e56ef0d80d1c51d429e72a1438cec40048db42",
      capturedAt: "2027-01-01T12:47:24.507948Z",
    },
    fixturePath: "modeles-open-weight-ow-13.txt",
    sha256: "c772975cc89f734894572744a6f25207cdbd362084347c7f3877ce96fc3a074c",
  }, [
    ["license", "models.license", /\nlicense: (apache-2\.0)\n/, "apache-2.0"],
  ]),
  ...cite("ow-14", {
    sourceUrl: "https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/",
    archive: {
      digest: "057659f8b2543dbc90b247a8cb6641c6fae3c0f097ae25d3f125bf1aacbf2dbf",
      capturedAt: "2027-01-01T12:47:18.761244Z",
    },
    archive_url: "https://web.archive.org/web/20261223125610/https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/",
    fixturePath: "modeles-open-weight-ow-14.txt",
    sha256: "45d0bf797913de8a255b19b74e1afae2d909bb27ae21d390a4ea67aad414e8f7",
  }, [
    ["license", "models.license", />(Apache 2\.0) license/, "Apache 2.0"],
  ]),
  ...cite("ow-15", {
    sourceUrl: "https://openai.com/index/introducing-gpt-oss/",
    archive: {
      digest: "8c0d750a65c37f2fe43db2f8f1ccdb91b46453b66e7ca1782d4cfd107e68a227",
      capturedAt: "2027-01-01T12:47:26.151075Z",
    },
    archive_url: "https://web.archive.org/web/20261218115322/https://openai.com/index/introducing-gpt-oss/",
    fixturePath: "modeles-open-weight-ow-15.txt",
    sha256: "b471de2b28fe2d2e88c9063f7275c5403baae89433ba1bf527e798ecaa90f7ed",
  }, [
    ["license", "models.license", /Available under the flexible (Apache 2\.0) license/, "Apache 2.0"],
  ]),
  ...cite("ow-16", {
    sourceUrl: "https://mistral.ai/news/mistral-5/",
    archive: {
      digest: "5cb3cda930a6c539d6bada54389bd8a89d9bfc7375f0bbe29b2bdb623ba1aa60",
      capturedAt: "2027-01-01T12:47:18.612080Z",
    },
    archive_url: "https://web.archive.org/web/20261223223455/https://mistral.ai/news/mistral-5/",
    fixturePath: "modeles-open-weight-ow-16.txt",
    sha256: "6958a19c6bee7b2b3799a5387f8575af30395eb22c4055f49dab1c7fe0c5cf20",
  }, [
    ["flash-nano-license", "models.license", /under the (Mistral Ecosystem Open-Weight 5) license/, "Mistral Ecosystem Open-Weight 5"],
    ["modified-mit", "models.license", /\(a (modified MIT) license\)/, "modified MIT"],
  ]),
  ...cite("ow-17", {
    sourceUrl: "https://huggingface.co/zai-org/GLM-5.4-FP8/raw/main/LICENSE",
    archive: {
      digest: "12802fe4b47b1bf247a923efa228ae1ccff067430685800e29c5690aa0eb8c04",
      capturedAt: "2027-01-01T12:47:26.486405Z",
    },
    fixturePath: "modeles-open-weight-ow-17-license.txt",
    sha256: "3f7252871b4b668e5b9aced8394ded77212f21eb7d16c43f6bb20186c59fe241",
  }, [
    ["license", "models.license", /^(GLM-5\.4 License)$/, "GLM-5.4 License"],
  ]),
  ...cite("ow-17", {
    sourceUrl: "https://huggingface.co/zai-org/GLM-5.4-FP8/raw/main/LICENSE",
    archive: {
      digest: "12802fe4b47b1bf247a923efa228ae1ccff067430685800e29c5690aa0eb8c04",
      capturedAt: "2027-01-01T12:47:26.486405Z",
    },
    fixturePath: "modeles-open-weight-ow-17.txt",
    sha256: "e9324b7f4ff6c03dcd118f4d8cf06d2628c573ba957b99f604b04d95f545b1bd",
  }, [
    ["maas-billion-usd", "models.license_revenue_threshold", /aggregate revenue of the Licensee and its affiliates exceeds (\d+) billion US dollars/, 1],
  ]),
  ...cite("ow-18", {
    sourceUrl: "https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    archive: {
      digest: "da05c356f773d22a0e1c6de390f280304d7cee6eb56fa161aa789d30dedba63b",
      capturedAt: "2027-01-01T12:47:28.511495Z",
    },
    archive_url: "https://web.archive.org/web/20261206175919/https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    fixturePath: "modeles-open-weight-ow-18-license.txt",
    sha256: "41b880b008b7f1ebb336e36d785726c27c6fded4934fe6909600037061f88a01",
  }, [
    ["license", "models.license", /^(Kimi K3\.1-Pro License)$/, "Kimi K3.1-Pro License"],
  ]),
  ...cite("ow-18", {
    sourceUrl: "https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    archive: {
      digest: "da05c356f773d22a0e1c6de390f280304d7cee6eb56fa161aa789d30dedba63b",
      capturedAt: "2027-01-01T12:47:28.511495Z",
    },
    archive_url: "https://web.archive.org/web/20261206175919/https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    fixturePath: "modeles-open-weight-ow-18.txt",
    sha256: "8dd7f816133e07dd08414da9c41266102ee7f6aa260b8e76e99fc6c88e3952f7",
  }, [
    ["million-mau", "models.license_mau_threshold", /more than (\d+) million\nmonthly active users/, 100],
    ["million-usd", "models.license_revenue_threshold", /more than (\d+) million US dollars/, 20],
  ]),
  ...cite("ow-18", {
    sourceUrl: "https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    archive: {
      digest: "da05c356f773d22a0e1c6de390f280304d7cee6eb56fa161aa789d30dedba63b",
      capturedAt: "2027-01-01T12:47:28.511495Z",
    },
    archive_url: "https://web.archive.org/web/20261206175919/https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/LICENSE",
    fixturePath: "modeles-open-weight-ow-18-maas.txt",
    sha256: "ffa74656571e5fcbf54f4eb2d5e9c69d65680de1aa1b402303b67b8b1459bd24",
  }, [
    ["maas-million-usd", "models.license_revenue_threshold", /aggregate revenue of the Licensee and its affiliates exceeds (\d+) million/, 20],
  ]),
  ...cite("ow-19", {
    sourceUrl: "https://dev.meta.ai/llama/llama4/license",
    archive: {
      digest: "285227d7d8c2ce2c9294cc057cdedef71d8985c4d9c9cbcd93e4ca9f2713af57",
      capturedAt: "2027-01-02T12:31:27.768000Z",
    },
    archive_url: "https://web.archive.org/web/20260615171120/https://www.llama.com/llama4/license/",
    fixturePath: "modeles-open-weight-ow-19.txt",
    sha256: "6d70b1303958ace2c652d10ffcb63cdd8436d49bc0e81c97373df4e329fad0c9",
  }, [
    ["license", "models.license", /licensed under the (Llama 4 Community License),/, "Llama 4 Community License"],
  ]),
  ...cite("ow-19", {
    sourceUrl: "https://dev.meta.ai/llama/llama4/license",
    archive: {
      digest: "285227d7d8c2ce2c9294cc057cdedef71d8985c4d9c9cbcd93e4ca9f2713af57",
      capturedAt: "2027-01-02T12:31:27.768000Z",
    },
    archive_url: "https://web.archive.org/web/20260615171120/https://www.llama.com/llama4/license/",
    fixturePath: "modeles-open-weight-ow-19-mau.txt",
    sha256: "b0895bb0db286f35a3ced44a485eeb1ac10a6a9d8b39bddbdc17d6bcb6441cd1",
  }, [
    ["million-mau", "models.license_mau_threshold", /greater than (\d+) million monthly active users/, 700],
  ]),
  ...cite("ow-20", {
    sourceUrl: "https://artificialanalysis.ai/models/kimi-k3-1-pro",
    archive: {
      digest: "cd9cbedf0155635c36ab4ab794ffb200d0def2644c1231575358117f2c452ec3",
      capturedAt: "2027-01-01T12:47:36.539430Z",
    },
    archive_url: "https://web.archive.org/web/20261223084124/https://artificialanalysis.ai/models/kimi-k3-1-pro",
    fixturePath: "modeles-open-weight-ow-20.txt",
    sha256: "44e8901bfcbb3311c5705c5805fb0696c29e5cd8eb49529e07a923bb59a77974",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 4.55],
  ]),
  ...cite("ow-21", {
    sourceUrl: "https://artificialanalysis.ai/models/deepseek-v4-1-flash",
    archive: {
      digest: "67a43d047f8e9ae94465efa74b334ebeb97a8e5a913ee4e16790c55b7dbd7275",
      capturedAt: "2027-01-01T12:47:32.528761Z",
    },
    archive_url: "https://web.archive.org/web/20270101125210/https://artificialanalysis.ai/models/deepseek-v4-1-flash",
    fixturePath: "modeles-open-weight-ow-21.txt",
    sha256: "ced5f4b4497c38b84a4078e4ad7db7270e7d4321f87ec7298a184e8a59d960ea",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 1.17],
  ]),
  ...cite("ow-22", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-flash",
    archive: {
      digest: "61c8c4a042cebf881a147ed980fdb47f7147bc7749a91ee8295c8f15bef956e6",
      capturedAt: "2027-01-01T12:47:34.555855Z",
    },
    archive_url: "https://web.archive.org/web/20261222173246/https://artificialanalysis.ai/models/mistral-5-0-flash",
    fixturePath: "modeles-open-weight-ow-22.txt",
    sha256: "f205801d67a9e06cbaf2c09c6973b59be089ef9798b9174013aaa0d7046106f4",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 0.97],
  ]),
  ...cite("ow-23", {
    sourceUrl: "https://artificialanalysis.ai/models/glm-5-4",
    archive: {
      digest: "237cee90216593e4bc4d5a098ad38ddd5771199959185bc1dbaee5d793ef73e7",
      capturedAt: "2027-01-01T12:47:38.507572Z",
    },
    archive_url: "https://web.archive.org/web/20261220102555/https://artificialanalysis.ai/models/glm-5-4",
    fixturePath: "modeles-open-weight-ow-23.txt",
    sha256: "10b695f07e7849fce92c84bb8b2f258688447a0058f673540610a725bec4471f",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 9.25],
  ]),
  ...cite("ow-24", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-nano",
    archive: {
      digest: "e2f508eff26ace804f99a10a48cc5ae1657e3a384617c60653636fac37f5b2de",
      capturedAt: "2027-01-01T12:47:42.501531Z",
    },
    archive_url: "https://web.archive.org/web/20261222173346/https://artificialanalysis.ai/models/mistral-5-0-nano",
    fixturePath: "modeles-open-weight-ow-24.txt",
    sha256: "79986007c1a0e5ebcbe1480d3d5e8c26c908688b1f0716be3bcfb212211c15e2",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 0.57],
  ]),
  ...cite("ow-25", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-large-4",
    archive: {
      digest: "49408a4a1e244b689b20f54b3f1185c0fe2c5dc3ca10c701d13db584115dfc0c",
      capturedAt: "2027-01-01T12:47:44.505763Z",
    },
    archive_url: "https://web.archive.org/web/20261220102603/https://artificialanalysis.ai/models/mistral-large-4",
    fixturePath: "modeles-open-weight-ow-25.txt",
    sha256: "29a8ecab04cc7a8c026787c18bc192db0fc1e95c01c27aebf6ab985618000188",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 1.79],
  ]),
  ...cite("ow-26", {
    sourceUrl: "https://artificialanalysis.ai/models/qwen4-35b-a3b",
    archive: {
      digest: "1835b547c5720846ce181d160c2a62dfd749674291d99f1ffcbae0674c0152ff",
      capturedAt: "2027-01-01T12:47:40.533569Z",
    },
    archive_url: "https://web.archive.org/web/20261223211931/https://artificialanalysis.ai/models/qwen4-35b-a3b",
    fixturePath: "modeles-open-weight-ow-26.txt",
    sha256: "1f232c5838192bfeb2c8357a6c6120ace03e2096ee7e67eeec9e8de3479199a6",
  }, [
    ["task-cost", "models.index_task_usd", /On average, it costs \$([\d.]+) per task/, 0.24],
  ]),
  ...cite("ow-20", {
    sourceUrl: "https://artificialanalysis.ai/models/kimi-k3-1-pro",
    archive: {
      digest: "1eabfa85d0b83eec306170439e5b50b38958f45483ab401a1b8cd9acc7a258a1",
      capturedAt: "2027-01-02T14:38:08.212000Z",
    },
    archive_url: "https://web.archive.org/web/20261223084124/https://artificialanalysis.ai/models/kimi-k3-1-pro",
    fixturePath: "modeles-open-weight-ow-20-speed.txt",
    sha256: "420a7577d28478cbdc03cc7919d68632350fea3b7ae433aeb0949d7ef6b5b926",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 39],
  ]),
  ...cite("ow-21", {
    sourceUrl: "https://artificialanalysis.ai/models/deepseek-v4-1-flash",
    archive: {
      digest: "9a78276808141b0f6b13c77582362088497ed79030ba711231fdf758a5a84a91",
      capturedAt: "2027-01-02T14:38:08.364000Z",
    },
    archive_url: "https://web.archive.org/web/20270101125210/https://artificialanalysis.ai/models/deepseek-v4-1-flash",
    fixturePath: "modeles-open-weight-ow-21-speed.txt",
    sha256: "3541ff3ad9dc868276aea114f99e77327a7aa05cb9cbadb31b5652a02c19fa92",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 231],
  ]),
  ...cite("ow-22", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-flash",
    archive: {
      digest: "606d5cc1d2b3923ab25d07ed501b8784fca72f362649d652ca668672a4195bd9",
      capturedAt: "2027-01-02T14:38:08.514000Z",
    },
    archive_url: "https://web.archive.org/web/20261222173246/https://artificialanalysis.ai/models/mistral-5-0-flash",
    fixturePath: "modeles-open-weight-ow-22-speed.txt",
    sha256: "7fd7fa9ebf7c10b61dbb04c17235f238c43dc7eddefe30dab2663980b0a0f5b1",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 255],
  ]),
  ...cite("ow-22", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-flash",
    archive: {
      digest: "606d5cc1d2b3923ab25d07ed501b8784fca72f362649d652ca668672a4195bd9",
      capturedAt: "2027-01-02T14:38:08.514000Z",
    },
    archive_url: "https://web.archive.org/web/20261222173246/https://artificialanalysis.ai/models/mistral-5-0-flash",
    fixturePath: "modeles-open-weight-ow-22-task-minutes.txt",
    sha256: "e78ce0e255bfbeaf6c0a9ca2d6a5051f45451b611a8b85693b5caca806891d74",
  }, [
    ["task-minutes", "models.index_task_minutes", /<p>At ([\d.]+) minutes per Intelligence Index task,/, 8.8],
  ]),
  ...cite("ow-23", {
    sourceUrl: "https://artificialanalysis.ai/models/glm-5-4",
    archive: {
      digest: "b196cd14a9db47a68a1454d2b6fd708ed8d5acc661360d235a316777fbe6c7a2",
      capturedAt: "2027-01-02T14:38:08.653000Z",
    },
    archive_url: "https://web.archive.org/web/20261220102555/https://artificialanalysis.ai/models/glm-5-4",
    fixturePath: "modeles-open-weight-ow-23-speed.txt",
    sha256: "3c56859d0dd0d856fd8fd78ea03daffafdab834f974820ef2f753342b3494c4f",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 112],
  ]),
  ...cite("ow-24", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-nano",
    archive: {
      digest: "d9d33ce0348f4db8a3375c1efe5c8d5d077ccfd0cc6a85008d64c93b59de7daa",
      capturedAt: "2027-01-02T14:38:08.775000Z",
    },
    archive_url: "https://web.archive.org/web/20261222173346/https://artificialanalysis.ai/models/mistral-5-0-nano",
    fixturePath: "modeles-open-weight-ow-24-speed.txt",
    sha256: "1dff5f7cfcadaa018c5c9dcaefe974226e07a5cca1e995b2d4d366ba9b3e30f9",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 347],
  ]),
  ...cite("ow-24", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-5-0-nano",
    archive: {
      digest: "d9d33ce0348f4db8a3375c1efe5c8d5d077ccfd0cc6a85008d64c93b59de7daa",
      capturedAt: "2027-01-02T14:38:08.775000Z",
    },
    archive_url: "https://web.archive.org/web/20261222173346/https://artificialanalysis.ai/models/mistral-5-0-nano",
    fixturePath: "modeles-open-weight-ow-24-task-minutes.txt",
    sha256: "e699d160c96f3603c7f486b4ce53cde9ef6dd958098438ff3572ef48db17d47d",
  }, [
    ["task-minutes", "models.index_task_minutes", /<p>At ([\d.]+) minutes per Intelligence Index task,/, 6.5],
  ]),
  ...cite("ow-25", {
    sourceUrl: "https://artificialanalysis.ai/models/mistral-large-4",
    archive: {
      digest: "9155e2334eda4823698089299ae8d927893d3ec0b83875ab8d5cc8c3b2d1383c",
      capturedAt: "2027-01-02T14:38:08.910000Z",
    },
    archive_url: "https://web.archive.org/web/20261220102603/https://artificialanalysis.ai/models/mistral-large-4",
    fixturePath: "modeles-open-weight-ow-25-speed.txt",
    sha256: "a679e47f17d6fdafc5133bfb414fc0c2f9e559c47ee85892648223c6cb07e7e8",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 106],
  ]),
  ...cite("ow-26", {
    sourceUrl: "https://artificialanalysis.ai/models/qwen4-35b-a3b",
    archive: {
      digest: "76bb62b26b24a68ff3b54008616fe9c8fe04af811c6a6a9b652421a28678bfbe",
      capturedAt: "2027-01-02T14:38:09.052000Z",
    },
    archive_url: "https://web.archive.org/web/20261223211931/https://artificialanalysis.ai/models/qwen4-35b-a3b",
    fixturePath: "modeles-open-weight-ow-26-speed.txt",
    sha256: "4bbb0bc911abb3b3fea8a4410aaa08e57e467deffbddcb7046b1cca8574019ca",
  }, [
    ["speed", "models.output_tokens_per_second", />Output speed<\/span> (\d+) tok\/s</, 98],
  ]),
  ...cite("ow-27", {
    sourceUrl: "https://artificialanalysis.ai/models/qwen4-35b-a3b",
    archive: {
      digest: "1835b547c5720846ce181d160c2a62dfd749674291d99f1ffcbae0674c0152ff",
      capturedAt: "2027-01-01T12:47:40.533569Z",
    },
    archive_url: "https://web.archive.org/web/20261223211931/https://artificialanalysis.ai/models/qwen4-35b-a3b",
    fixturePath: "modeles-open-weight-ow-27.txt",
    sha256: "49936ba4bed7841b11358309d5fb98336dd972e15f3dc9fc20fda6b948f3af45",
  }, [
    ["input", "models.api_input_usd", /Qwen4 35B A3B costs \$([\d.]+) per 1M input tokens/, 0.06],
    ["output", "models.api_output_usd", /Qwen4 35B A3B costs \$[\d.]+ per 1M input tokens and \$([\d.]+) per 1M output tokens/, 0.36],
    ["provider", "models.api_provider", /based on (Alibaba)&#x27;s API/, "Alibaba"],
  ]),
  ...cite("ow-28", {
    sourceUrl: "https://mistral.ai/news/mistral-5/",
    archive: {
      digest: "5cb3cda930a6c539d6bada54389bd8a89d9bfc7375f0bbe29b2bdb623ba1aa60",
      capturedAt: "2027-01-01T12:47:18.612080Z",
    },
    archive_url: "https://web.archive.org/web/20261223223455/https://mistral.ai/news/mistral-5/",
    fixturePath: "modeles-open-weight-ow-28.txt",
    sha256: "ba3878aa08ef7588deef38e956bfe8ec9c04003fdda3b2c366bea0a80d28bdde",
  }, [
    ["input", "models.api_input_usd", /Mistral 5 Nano at: \$([\d.]+) input \/ M,/, 0.105],
    ["output", "models.api_output_usd", /Mistral 5 Nano at: \$[\d.]+ input \/ M, \$[\d.]+ cached input \/ M, and \$([\d.]+) output \/ M tokens/, 0.3],
    ["cached-input", "models.api_cached_input_usd", /Mistral 5 Nano at: \$[\d.]+ input \/ M, \$([\d.]+) cached input \/ M/, 0.0125],
  ]),
  ...cite("ow-29", {
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    archive: {
      digest: "bf037415fd61bc77116e3760cc4dbb2eafbbee28da3f2e9439ddc2a85770e2b5",
      capturedAt: "2027-01-01T12:47:20.480237Z",
    },
    archive_url: "https://web.archive.org/web/20270101113300/https://api-docs.deepseek.com/quick_start/pricing/",
    fixturePath: "modeles-open-weight-ow-29.txt",
    sha256: "7f187e6721c22764c1ec18f788e56f3849caa70d7afc285c26f0bd4c64701115",
  }, [
    ["off-peak-input", "models.api_input_usd", /1M INPUT TOKENS<br>\(CACHE MISS\)<\/td><td>OFF-PEAK<\/td><td>\$([\d.]+)<\/td>/, 0.15],
    ["off-peak-output", "models.api_output_usd", /1M OUTPUT TOKENS<\/td><td>OFF-PEAK<\/td><td>\$([\d.]+)<\/td>/, 0.6],
    ["peak-input", "models.api_input_usd", /1M INPUT TOKENS<br>\(CACHE MISS\)<\/td><td>OFF-PEAK<\/td><td>\$[\d.]+<\/td><td>\$[\d.]+<\/td><\/tr><tr><td>PEAK<\/td><td>\$([\d.]+)<\/td>/, 0.3],
    ["peak-output", "models.api_output_usd", /1M OUTPUT TOKENS<\/td><td>OFF-PEAK<\/td><td>\$[\d.]+<\/td><td>\$[\d.]+<\/td><\/tr><tr><td>PEAK<\/td><td>\$([\d.]+)<\/td>/, 1.2],
  ]),
  ...cite("ow-29", {
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    archive: {
      digest: "bf037415fd61bc77116e3760cc4dbb2eafbbee28da3f2e9439ddc2a85770e2b5",
      capturedAt: "2027-01-01T12:47:20.480237Z",
    },
    archive_url: "https://web.archive.org/web/20270101113300/https://api-docs.deepseek.com/quick_start/pricing/",
    fixturePath: "modeles-open-weight-ow-29-cache.txt",
    sha256: "b54887a9d2beee708056347f24655b9a04b9fc7aae591092ac8b9992c4067c09",
  }, [
    ["cached-off-peak", "models.api_cached_input_usd", /1M INPUT TOKENS<br>\(CACHE HIT\)<\/td><td>OFF-PEAK<\/td><td>\$([\d.]+)<\/td>/, 0.003],
  ]),
  ...cite("ow-29", {
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    archive: {
      digest: "bf037415fd61bc77116e3760cc4dbb2eafbbee28da3f2e9439ddc2a85770e2b5",
      capturedAt: "2027-01-01T12:47:20.480237Z",
    },
    archive_url: "https://web.archive.org/web/20270101113300/https://api-docs.deepseek.com/quick_start/pricing/",
    fixturePath: "modeles-open-weight-ow-29-schedule.txt",
    sha256: "6b0fea54d040068ed9d640b4460eab2bcf9f0eadf88da8e507802fee7f86a0f7",
  }, [
    ["off-peak-discount", "models.api_off_peak_discount", /Off-peak rates are (half) of the peak rates/, "half"],
  ]),
  ...cite("ow-30", {
    sourceUrl: "https://mistral.ai/news/mistral-5/",
    archive: {
      digest: "5cb3cda930a6c539d6bada54389bd8a89d9bfc7375f0bbe29b2bdb623ba1aa60",
      capturedAt: "2027-01-01T12:47:18.612080Z",
    },
    archive_url: "https://web.archive.org/web/20261223223455/https://mistral.ai/news/mistral-5/",
    fixturePath: "modeles-open-weight-ow-30.txt",
    sha256: "ba3878aa08ef7588deef38e956bfe8ec9c04003fdda3b2c366bea0a80d28bdde",
  }, [
    ["input", "models.api_input_usd", /Mistral 5 Flash is priced at \$([\d.]+) input \/ M,/, 0.21],
    ["output", "models.api_output_usd", /Mistral 5 Flash is priced at \$[\d.]+ input \/ M, \$[\d.]+ cached input \/ M, and \$([\d.]+) output \/ M tokens/, 0.6],
    ["cached-input", "models.api_cached_input_usd", /Mistral 5 Flash is priced at \$[\d.]+ input \/ M, \$([\d.]+) cached input \/ M/, 0.025],
  ]),
  ...cite("ow-31", {
    sourceUrl: "https://artificialanalysis.ai/models/kimi-k3-1-pro",
    archive: {
      digest: "cd9cbedf0155635c36ab4ab794ffb200d0def2644c1231575358117f2c452ec3",
      capturedAt: "2027-01-01T12:47:36.539430Z",
    },
    archive_url: "https://web.archive.org/web/20261223084124/https://artificialanalysis.ai/models/kimi-k3-1-pro",
    fixturePath: "modeles-open-weight-ow-31.txt",
    sha256: "531f0f15629ae1e2b0cb82ddfcc13e4205c07a31bdae546ac5e7daabc29a63fb",
  }, [
    ["kimi-input", "models.api_input_usd", /Kimi K3\.1 Pro costs \$([\d.]+) per 1M input tokens/, 2],
    ["kimi-output", "models.api_output_usd", /Kimi K3\.1 Pro costs \$[\d.]+ per 1M input tokens and \$([\d.]+) per 1M output tokens/, 10],
    ["kimi-provider", "models.api_provider", /based on (Kimi)&#x27;s API/, "Kimi"],
  ]),
  ...cite("ow-31", {
    sourceUrl: "https://artificialanalysis.ai/models/glm-5-4",
    archive: {
      digest: "237cee90216593e4bc4d5a098ad38ddd5771199959185bc1dbaee5d793ef73e7",
      capturedAt: "2027-01-01T12:47:38.507572Z",
    },
    archive_url: "https://web.archive.org/web/20261220102555/https://artificialanalysis.ai/models/glm-5-4",
    fixturePath: "modeles-open-weight-ow-31-glm.txt",
    sha256: "7c64750b7e0da42c31200c49070425b584661012863c2d8bed19ffae244e934c",
  }, [
    ["glm-input", "models.api_input_usd", /GLM-5\.4 costs \$([\d.]+) per 1M input tokens/, 1.4],
    ["glm-output", "models.api_output_usd", /GLM-5\.4 costs \$[\d.]+ per 1M input tokens and \$([\d.]+) per 1M output tokens/, 4.4],
    ["glm-provider", "models.api_provider", /based on (Z\.ai)&#x27;s API/, "Z.ai"],
  ]),
  ...cite("ow-32", {
    sourceUrl: "https://mistral.ai/news/mistral-5/",
    archive: {
      digest: "5cb3cda930a6c539d6bada54389bd8a89d9bfc7375f0bbe29b2bdb623ba1aa60",
      capturedAt: "2027-01-01T12:47:18.612080Z",
    },
    archive_url: "https://web.archive.org/web/20261223223455/https://mistral.ai/news/mistral-5/",
    fixturePath: "modeles-open-weight-ow-32.txt",
    sha256: "85e9cd5cf543f4e0fcb807cff276c5c812fd18eeeb85d7c75eabbd0a51701701",
  }, [
    ["gpu", "models.deployment_gpu", /(single NVIDIA Hopper GPU)$/, "single NVIDIA Hopper GPU"],
  ]),
  ...cite("ow-33", {
    sourceUrl: "https://openai.com/index/introducing-gpt-oss/",
    archive: {
      digest: "8c0d750a65c37f2fe43db2f8f1ccdb91b46453b66e7ca1782d4cfd107e68a227",
      capturedAt: "2027-01-01T12:47:26.151075Z",
    },
    archive_url: "https://web.archive.org/web/20261218115322/https://openai.com/index/introducing-gpt-oss/",
    fixturePath: "modeles-open-weight-ow-33.txt",
    sha256: "5cc684232ce41a09fbd9f52886c92024cb77ffbeb2bf16a1cb9fa9f952d18ba1",
  }, [
    ["120b", "models.deployment_memory_gb", /gpt-oss-120B model to run within (\d+)GB/, 80],
    ["20b", "models.deployment_memory_gb", /gpt-oss-20b only requires (\d+)GB/, 16],
  ]),
  ...cite("ow-34", {
    sourceUrl: "https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    archive: {
      digest: "26b277e77b33ce1858d5f8748d95a256090b56abc5e71a5c8b341f15411eaef4",
      capturedAt: "2027-01-01T12:47:17.125441Z",
    },
    archive_url: "https://web.archive.org/web/20261225213600/https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    fixturePath: "modeles-open-weight-ow-34.txt",
    sha256: "e12728df65cd7804f2916fa757a4be3ba799a764d9f2f685d3b855da9ec569f2",
  }, [
    ["gpu", "models.deployment_gpu", /fitting in a (single NVIDIA H100 GPU)\./, "single NVIDIA H100 GPU"],
  ]),
  ...cite("ow-35", {
    sourceUrl: "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
    archive: {
      digest: "a7942ca496b24bd85f29c53693e8845ef81c6cbe6c8da7af0c453fadffd195e3",
      capturedAt: "2027-01-01T12:47:20.874205Z",
    },
    archive_url: "https://web.archive.org/web/20261231194151/https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
    fixturePath: "modeles-open-weight-ow-35.txt",
    sha256: "970acb1587424cc838679cf779d2939223759f4a1a33675357af6b9d139f4e4e",
  }, [
    ["total", "models.total_parameters", /model with (\d+)B parameters/, 30],
  ]),
  ...cite("ow-35", {
    sourceUrl: "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
    archive: {
      digest: "a7942ca496b24bd85f29c53693e8845ef81c6cbe6c8da7af0c453fadffd195e3",
      capturedAt: "2027-01-01T12:47:20.874205Z",
    },
    archive_url: "https://web.archive.org/web/20261231194151/https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
    fixturePath: "modeles-open-weight-ow-35-license.txt",
    sha256: "fa2e4c21de1be835fb7227259f7ffd3c80410c44c5f5e0e06c6fa98ee0470368",
  }, [
    ["license", "models.license", />(Apache 2\.0)<\/a>/, "Apache 2.0"],
  ]),
];

// Evidence for the Large 4 licence discrepancy. This rule is verified only by the audit test.
export const blockedOpenWeightRules = [
  ...cite("ow-16", {
    sourceUrl: "https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/raw/main/LICENSE",
    archive: {
      digest: "d242ebedb53ffd7e26c220e3305665ca47e4e5267fa62ff4cdeb3953b8353c78",
      capturedAt: "2027-01-02T12:33:12.341000Z",
    },
    fixturePath: "modeles-open-weight-ow-16-large-4.txt",
    sha256: "2063d9293d366484f1cb9577770967ea080ba5a27a2e853691176a4a99e86f15",
  }, [
    ["large-4-license", "models.license", /^(Mistral Ecosystem Open-Weight License)\./, "Mistral Ecosystem Open-Weight License"],
  ]),
];
