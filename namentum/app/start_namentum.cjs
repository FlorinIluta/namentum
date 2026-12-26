'use strict';
                                                                                                                                               
                                                                                                                                                  
                                                                                                                                       
var v = process.versions.node.split('.'), major = Number(v[0]), minor = Number(v[1]);
if (major > 22 || (major === 22 && minor >= 13)) {
  import('./start_main.mjs').then(function (m) { return m.startNamentumV1(); }).then(function (code) { process.exit(code); }, function (e) {
    console.log('Namentum could not start. ' + String((e && e.message) || e)); process.exit(3);
  });
} else {
  console.log('This computer has Node.js ' + process.versions.node + '. Namentum needs version 22.13 or newer.');
  console.log('Install the newest version from https://nodejs.org, then start Namentum again.');
  process.exit(3);
}
