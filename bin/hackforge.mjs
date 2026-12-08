#!/usr/bin/env node
import { main } from "../src/cli.mjs";

main(process.argv.slice(2)).catch((error) => {
  if (error?.code === "HACKFORGE_ERROR" || error?.name === "HackforgeError") {
    console.error(`\nHACKFORGE ERROR [${error.code}]\n${error.message}\n`);
  } else {
    console.error(`\nHACKFORGE ERROR\n${error?.stack || error}\n`);
  }
  process.exitCode = 1;
});
