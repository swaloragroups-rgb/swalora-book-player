const fs = require('fs');
const path = require('path');

const baseDir = process.cwd();
const interDir = path.join(baseDir, 'public', 'resources', 'Interactivities');
const defaultMasterFolder = path.join(baseDir, 'src', 'components', 'Intractivity_templates');
const pagesJsonPath = path.join(baseDir, 'src', 'data', 'pages.json');

function copyFolderSync(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  fs.readdirSync(from).forEach(element => {
    const stat = fs.lstatSync(path.join(from, element));
    if (stat.isFile()) {
      fs.copyFileSync(path.join(from, element), path.join(to, element));
    } else if (stat.isDirectory()) {
      copyFolderSync(path.join(from, element), path.join(to, element));
    }
  });
}

function extractTopLevelBlocks(jsContent) {
  // Simple extraction for default data.js
  const match = jsContent.match(/window\.QUIZ_DATA\s*=\s*\{/);
  if (!match) return {};
  // Very rough parsing for default fallback
  return { "activity": "{}" };
}

if (!fs.existsSync(pagesJsonPath)) {
  console.error("pages.json not found");
  process.exit(1);
}

const pagesJson = JSON.parse(fs.readFileSync(pagesJsonPath, 'utf8'));
let createdCount = 0;

for (const [page, items] of Object.entries(pagesJson)) {
  for (const item of items) {
    if (item.type === 'iframe' && item.link) {
      let folderName = null;
      
      // Check for link pattern: resources/Interactivities/Page/index.html?page=Page_11
      const urlMatch = item.link.match(/page=([^&]+)/);
      if (urlMatch) {
        folderName = urlMatch[1];
      } else {
        // Check for link pattern: resources/Interactivities/Page_8/index.html
        const pathMatch = item.link.match(/resources\/Interactivities\/([^\/]+)\//);
        if (pathMatch && pathMatch[1] !== 'Page') {
          folderName = pathMatch[1];
        }
      }

      if (folderName) {
        const folderPath = path.join(interDir, folderName);
        if (!fs.existsSync(folderPath)) {
          console.log(`Creating missing folder: ${folderName}`);
          fs.mkdirSync(folderPath, { recursive: true });
          
          // Copy images from master folder
          let imgSource = '';
          for (const candidate of ['images', 'img']) {
            const pth = path.join(defaultMasterFolder, candidate);
            if (fs.existsSync(pth) && fs.statSync(pth).isDirectory()) {
              imgSource = pth;
              break;
            }
          }
          if (imgSource) {
            const destImgDir = path.join(folderPath, path.basename(imgSource));
            copyFolderSync(imgSource, destImgDir);
          }

          // Create a default data.js
          const dataJs = `
window.QUIZ_DATA = {
    title: "",
    type: "unknown",
    description: "",
}
`;
          fs.writeFileSync(path.join(folderPath, 'data.js'), dataJs, 'utf8');
          createdCount++;
        }
      }
    }
  }
}

console.log(`Finished. Created ${createdCount} missing folders.`);
