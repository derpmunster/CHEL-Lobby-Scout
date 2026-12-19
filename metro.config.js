const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// assets/reader.html reads text from photos. It ships with the app as a file.
config.resolver.assetExts.push('html');

// Screens from the first version. They no longer work and would stop the app, so they're skipped if they're still in the folder.
// Once those files are deleted, this can go too.
const old = /[\\/]src[\\/](data[\\/]|app[\\/](match[\\/]|compare\.tsx|report\.tsx|welcome\.tsx|club[\\/]\[id\]\.tsx|\(tabs\)[\\/](rankings|search)\.tsx)).*/;
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(old);
module.exports = config;
