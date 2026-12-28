// Brücke zwischen Spiel und Windows-Programm: Das Spiel darf nur seine Achievements lesen und schreiben, sonst nichts.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('achievementDatei', { lesen: () => ipcRenderer.invoke('achievements-lesen'), schreiben: liste => ipcRenderer.invoke('achievements-schreiben', liste) });
