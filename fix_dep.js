#!/usr/bin/env node
const fs = require('fs');
const path = 'C:\\Users\\darwi\\punto-cero-system\\packages\\business-adapter\\package.json';
let content = fs.readFileSync(path, 'utf8');
let oldText = '    "universal-adapter": "workspace:^",';
let newText = '    "punto-cero-universal-adapter": "workspace:^",';
if (content.includes(oldText)) {
  content = content.replace(oldText, newText);
  fs.writeFileSync(path, content, 'utf8');
  console.log('Replaced universal-adapter with punto-cero-universal-adapter');
} else {
  console.log('oldText not found in file');
  // Let's print what's in the dependencies section
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('universal')) {
      console.log(`Line ${i+1}: ${lines[i]}`);
    }
  }
}