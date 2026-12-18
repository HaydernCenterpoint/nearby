import assert from "node:assert/strict";
import { editionForBrowser } from "../src/lib/editions";
import { networkCenter, searchRadius } from "../src/lib/places";

assert.equal(editionForBrowser(["vi-VN", "en-US"]), "vn");
assert.equal(editionForBrowser(["de-AT", "en"]), "de");
assert.equal(editionForBrowser(["fr"]), "fr");
assert.equal(editionForBrowser(["uk-UA"]), "ua");
assert.equal(editionForBrowser(["hi-IN"]), "in");
assert.equal(editionForBrowser(["th-TH"]), "th");
assert.equal(editionForBrowser(["es-MX"]), "es");
assert.equal(editionForBrowser(["en-GB"]), "uk");
assert.equal(editionForBrowser(["en-US"]), "us");
assert.equal(editionForBrowser(["en"], "Europe/London"), "uk");
assert.equal(editionForBrowser(["en"], "America/New_York"), "us");
assert.equal(editionForBrowser(["en"], "Asia/Ho_Chi_Minh"), "world");
assert.equal(editionForBrowser(["zh-CN", "en-US"]), "us");
assert.equal(editionForBrowser(["ja"]), "world");
assert.equal(editionForBrowser([]), "world");

assert.equal(searchRadius(3000, 1000), 3000);
assert.equal(searchRadius(999, 1000), 1000);
assert.equal(searchRadius("5000", 1000), 1000);
assert.equal(searchRadius(undefined, 5000), 5000);

assert.deepEqual(networkCenter({ latitude: "16.06778", longitude: "108.22083" }), { lat: 16.06778, lng: 108.22083 });
assert.equal(networkCenter(undefined), null);
assert.equal(networkCenter({}), null);
assert.equal(networkCenter({ latitude: "0", longitude: "0" }), null);
assert.equal(networkCenter({ latitude: "16.0", longitude: "200" }), null);
console.log("Edition detection, search radius and network center checks passed.");
