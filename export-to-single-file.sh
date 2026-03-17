#!/bin/bash

OUTPUT_FILE="/Users/nithink/Downloads/Pacman-Path-Finder 2/pacman-path-finder-full-code.txt"

echo "Pacman Path Finder Full Codebase" > "$OUTPUT_FILE"
echo "======================================" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

find . -type f \
    -not -path "./node_modules/*" \
    -not -path "./.git/*" \
    -not -path "./dist/*" \
    -not -path "./.local/*" \
    -not -name "*.zip" \
    -not -name "*.mp4" \
    -not -name "*.webm" \
    -not -name "*.png" \
    -not -name "*.jpg" \
    -not -name "package-lock.json" \
    -not -path "./attached_assets/*" \
    -not -name "pacman-path-finder-full-code.txt" | while read -r file; do
    echo "--- FILE: ${file#./} ---" >> "$OUTPUT_FILE"
    echo "\`\`\`" >> "$OUTPUT_FILE"
    cat "$file" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
    echo "\`\`\`" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
done

echo "Export complete!"
