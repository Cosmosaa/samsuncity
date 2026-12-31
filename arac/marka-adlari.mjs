import fs from "fs"; export const MARKALI = new Set(Object.keys(JSON.parse(fs.readFileSync("veri/logo.json", "utf8")))); // zaten logosu olan zincirler
