# Sample IES Files

This folder contains sample IES files that can be used with the Photometric Viewer.

## Auto-Loading Behavior

The application will automatically load the **first IES file** it finds in this folder when starting up. The files are processed in alphabetical order, so:

- If you have multiple files, the one that comes first alphabetically will be loaded
- If you want a specific file to load by default, rename it to start with a character that comes first (like "A_" or "01_")

## Current Files

- **FL50w.ies** - Currently the default file that loads automatically

## Adding More Files

You can add additional IES files to this folder:
1. Simply copy any `.ies` file into this folder
2. Restart the application 
3. The first file alphabetically will be loaded automatically
4. Users can still upload additional files through the web interface

## File Format

All files should be in standard IES format (.ies extension) and contain valid photometric data for proper visualization in the polar chart.