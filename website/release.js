// The version on the page and its files. While "published" is false, the page says that the download is being
// prepared and shows no links. An empty url marks a system whose app comes in a later version.
window.RELEASE = {
  published: true,
  version: "0.1.0",
  date: "2027-01-01",
  repository: "https://github.com/erkawit/IngUn-Notes",
  windows: { url: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/IngUn-Notes-Setup-x64.exe", portable: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/IngUn-Notes-Portable-x64.exe", size: "" },
  mac: { url: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/IngUn-Notes-macOS-universal.dmg", size: "" },
  linux: { url: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/IngUn-Notes-Linux-x64.deb", tgz: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/IngUn-Notes-Linux-x64.tar.gz", size: "" },
  android: { url: "", size: "" }, // 0.1.0 has no Android app: it comes once the signing key works,
  sums: "https://github.com/erkawit/IngUn-Notes/releases/latest/download/SHA256SUMS.txt",
};
