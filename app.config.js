// Ergänzt app.json dynamisch: Beim Web-Build für GitHub Pages läuft die App unter
// einem Unterpfad (/Fu-ball-Impostor). Lokal und in Expo Go bleibt alles wie gehabt.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_WEB_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
