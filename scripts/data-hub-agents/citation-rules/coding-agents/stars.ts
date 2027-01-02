import type { CitationRule } from "../../citations";
import pins from "./stars.json";

export const starRules: CitationRule[] = pins.map(({ id, repository, ...pin }) => ({
  ...pin,
  id,
  dataset: "coding-agents",
  metric: "coding.github_stars",
  key: id,
  figureIds: [id],
  sourceUrl: "https://github.com/" + repository,
  fixturePath: "coding-agents/" + id + ".txt",
  extractor: new RegExp(
    '^"stargazerCount":([0-9]+),"watcherCount":[0-9]+,"forksCount":[0-9]+,"stargazersPath":"/' +
    repository.replaceAll(".", "\\.") + '/stargazers"$',
  ),
}));
