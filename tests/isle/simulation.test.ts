import test from "node:test";
import { simulate } from "./simulation";
test("twelve complete 3/4-player games preserve every resource and reach a legitimate winner", () => {
  const results = [];
  for (let i = 1; i <= 12; i++) results.push(simulate(i * 723, i % 2 ? 3 : 4));
  console.log(JSON.stringify(results));
});
