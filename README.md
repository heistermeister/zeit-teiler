# ZeitTeiler 🕒

ZeitTeiler ist eine moderne, serverfreie Web-Applikation (ähnlich wie Splitwise oder Tricount), bei der es statt um Geld um **Zeit** geht. Sie ist für Freundeskreise gedacht, benötigt keine Registrierung oder Datenbank und kann direkt als statische Seite bei GitHub Pages gehostet werden.

## ✨ Features
- **Keine Anmeldung**: Daten werden sicher im `localStorage` deines Browsers gespeichert.
- **Einfaches Teilen**: Generiere einen Freigabelink (komprimiertes JSON im URL-Hash) oder einen QR-Code zum Scannen.
- **Flexibler Zeitausgleich**: Berechnet automatisch den optimalen Ausgleich ("Wer hilft wem wie lange?").
- **Detaillierte Bilanzen**: Visualisierung der Zeitbilanz jedes Mitglieds.
- **Export & Import**: Sichere deine Daten als `.json`-Datei oder stelle sie wieder her.
- **Dark Mode**: Schickes, modernes Slate-Dark UI mit flüssigen Animationen.

---

## 🚀 Hosting bei GitHub Pages

Da die Webapp vollständig clientseitig läuft (kein Backend, keine Datenbank), kannst du sie kostenlos auf GitHub Pages hosten:

### 1. Repository auf GitHub erstellen
1. Gehe auf [github.com](https://github.com/) und erstelle ein neues, öffentliches Repository mit dem Namen `zeit-teiler`.
2. Lasse die Optionen für README, .gitignore und Lizenz weg (da wir diese lokal schon haben).

### 2. Projekt hochladen (Push)
Öffne dein Terminal im Projektverzeichnis und führe folgende Befehle aus:

```bash
# Git initialisieren (falls noch nicht geschehen)
git init

# Alle Dateien hinzufügen und committen
git add .
git commit -m "Initialer Commit für ZeitTeiler"

# Hauptbranch in 'main' umbenennen
git branch -M main

# Verbindung zu deinem GitHub-Repository herstellen
# (Ersetze DEIN-USERNAME durch deinen echten GitHub-Nutzernamen!)
git remote add origin https://github.com/DEIN-USERNAME/zeit-teiler.git

# Code hochladen
git push -u origin main
```

### 3. GitHub Pages aktivieren
1. Gehe in deinem GitHub-Repository auf den Tab **Settings** (Einstellungen).
2. Klicke in der linken Navigationsleiste auf **Pages**.
3. Wähle unter **Build and deployment** -> **Source** die Option **Deploy from a branch**.
4. Wähle unter **Branch** den Branch `main` und das Verzeichnis `/ (root)` aus.
5. Klicke auf **Save** (Speichern).

Nach wenigen Minuten ist deine App unter `https://DEIN-USERNAME.github.io/zeit-teiler/` weltweit erreichbar!
