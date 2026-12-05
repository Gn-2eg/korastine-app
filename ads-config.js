// KORASTINE ad slots: the single switch.
//
// While `enabled` is false this file and ks-ads.js contact no network, load
// no script, render nothing, and reserve no space. The slots stay hidden.
//
// Activation requires ALL of the following, in one deploy:
//   1. enabled: true
//   2. publisherId: the real publisher ID from George's own ad-network account
//   3. scriptUrl: the loader URL copied from that account
//   4. ads.txt published with the same publisher ID
//   5. CSP hosts for the network added in scripts/security-policies.mjs
//   6. privacy wording reviewed (it currently says no personalized ads)
// Bump the ?v= on both files in index.html and scripts/build-seo-preview.mjs
// when this config changes so returning visitors pick it up.
self.KS_ADS_CONFIG = Object.freeze({
  enabled: false,
  publisherId: "",
  scriptUrl: ""
});
