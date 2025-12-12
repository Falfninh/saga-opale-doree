class Game {
    constructor() {
        this.universe = new Universe();
        this.world = new WorldGenerator(this.universe);
        this.ai = new AIEngine(this.world);
        this.simulation = new Simulation(this.world, this.ai);
        
        this.selectedEntity = null;
        this.followingCharacter = null;
        
        this.init();
    }
    
    init() {
        this.world.generateWorld();
        this.world.generateCharacters(20);
        this.world.generateGems(3);
        
        this.renderWorld();
        this.updateUI();
        this.setupEventListeners();
        
        this.addToLog("=== SAGA DE L'OPALE DORÉE ===", 'system');
        this.addToLog("Nouveau monde généré avec IA avancée!", 'info');
        this.addToLog("Appuyez sur ESPACE pour démarrer la simulation.", 'info');
        this.addToLog("Le Chevalier Gris apparaîtra au jour 10.", 'info');
    }
    
    setupEventListeners() {
        document.getElementById('world-map').addEventListener('click', (e) => {
            if (e.target.classList.contains('entity') || 
                e.target.classList.contains('object') ||
                e.target.classList.contains('building') ||
                e.target.classList.contains('terrain') ||
                e.target.classList.contains('sunlight')) {
                
                const x = parseInt(e.target.dataset.x);
                const y = parseInt(e.target.dataset.y);
                const type = e.target.dataset.type;
                const id = e.target.dataset.id;
                
                this.inspectEntity(x, y, type, id);
            }
        });
        
        document.getElementById('world-map').addEventListener('mouseover', (e) => {
            if (e.target.classList.contains('entity') || 
                e.target.classList.contains('object') ||
                e.target.classList.contains('building')) {
                
                const x = parseInt(e.target.dataset.x);
                const y = parseInt(e.target.dataset.y);
                const type = e.target.dataset.type;
                const id = e.target.dataset.id;
                
                this.showTooltip(x, y, type, id);
            }
        });
        
        document.getElementById('world-map').addEventListener('mouseout', () => {
            this.hideTooltip();
        });
        
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case ' ':
                    e.preventDefault();
                    this.toggleSimulation();
                    break;
                case 'm':
                case 'M':
                    this.generateWorld();
                    break;
                case 'c':
                case 'C':
                    this.addCharacters();
                    break;
                case 'g':
                case 'G':
                    this.addGems();
                    break;
                case 'f':
                case 'F':
                    this.centerOnCharacter();
                    break;
                case 'l':
                case 'L':
                    this.showStats();
                    break;
                case 's':
                case 'S':
                    if (e.ctrlKey) this.saveWorld();
                    break;
                case '+':
                    this.speedUp();
                    break;
                case '-':
                    this.speedDown();
                    break;
                case '?':
                    this.showHelp();
                    break;
                case 'd':
                case 'D':
                    if (this.selectedEntity) {
                        this.communicateWithGreyKnight(this.selectedEntity.id);
                    }
                    break;
            }
        });
        
        setInterval(() => {
            if (this.simulation.isRunning) {
                this.renderWorld();
                this.updateUI();
            }
        }, 100);
    }
    
    renderWorld() {
        const mapElement = document.getElementById('world-map');
        mapElement.innerHTML = this.world.renderWorld();
        
        if (this.followingCharacter && this.followingCharacter.alive) {
            this.world.centerOn(this.followingCharacter.x, this.followingCharacter.y);
        }
    }
    
    updateUI() {
        const stats = this.simulation.stats;
        
        document.getElementById('day').textContent = this.world.currentDay;
        document.getElementById('humans').textContent = stats.humans;
        document.getElementById('infected').textContent = stats.infected;
        document.getElementById('gems').textContent = stats.gems;
        document.getElementById('tanned').textContent = stats.tanned;
        document.getElementById('dead').textContent = stats.totalDeaths || 0;
        document.getElementById('speed').textContent = `${this.simulation.speed}x`;
        document.getElementById('state').textContent = this.simulation.isRunning ? 'En cours' : 'Arrêtée';
        document.getElementById('turn').textContent = this.world.currentDay;
        document.getElementById('maria-lineage').textContent = stats.mariaLineage;
        document.getElementById('karl-lineage').textContent = stats.karlLineage;
        
        const phase = this.universe.getPhase(this.world.currentPhase);
        document.getElementById('phase').textContent = `${this.world.currentPhase} - ${phase.name}`;
        
        const basesHuman = document.getElementById('bases-human');
        const basesInfected = document.getElementById('bases-infected');
        if (basesHuman) basesHuman.textContent = stats.basesHuman;
        if (basesInfected) basesInfected.textContent = stats.basesInfected;
        
        document.getElementById('live-events').innerHTML = this.simulation.eventLog.map(event => {
            return `<div class="log-entry event-${event.type}">
                <span class="day">Jour ${event.day}:</span> ${event.text}
            </div>`;
        }).join('');
    }
    
    showTooltip(x, y, type, id) {
        const tooltip = document.getElementById('tooltip');
        let content = '';
        
        if (type === 'character') {
            const character = this.world.characters.find(c => c.id === parseInt(id));
            if (character) {
                content = `<strong>${character.name}</strong><br>
                          ${character.race} (${character.infected ? 'Infecté' : 'Sain'})<br>
                          Peau: ${character.skin}<br>
                          Bronzage: ${character.tan}/10<br>
                          PV: ${character.hp}<br>
                          Enfants: ${character.children || 0}`;
                
                if (character.specialTraits?.isMariaLineage) {
                    content += `<br>📜 <strong>Lignée Maria</strong>`;
                }
                if (character.specialTraits?.isKarlLineage) {
                    content += `<br>🦠 <strong>Lignée Karl</strong>`;
                }
            }
        } else if (type === 'object') {
            if (id === 'grey_knight') {
                const knight = this.world.getGreyKnight();
                content = `<strong>Chevalier Gris</strong><br>
                          Tueur d'Infectés et Gemmes<br>
                          Victimes: ${knight?.kills || 0}<br>
                          Gemmes détruites: ${knight?.gemsDestroyed || 0}<br>
                          PV: ${knight?.hp || 0}`;
                          
                if (knight?.neantienGrudge) {
                    content += `<br>⚠️ <strong>Rancune envers les Néantiens</strong>`;
                }
            } else if (id && id.startsWith('gem_')) {
                const gem = this.world.objects.find(o => o.id === id);
                content = `<strong>Opale Dorée</strong><br>
                          Cherche à infecter<br>
                          Pattes: ${gem?.crawlsOn || 0}`;
            }
        } else if (type === 'building') {
            const faction = document.querySelector(`[data-x="${x}"][data-y="${y}"]`).dataset.faction;
            const building = this.world.getBuildingAt(x, y);
            content = `<strong>Base ${faction === 'human' ? 'Humaine' : 'Infectée'}</strong><br>
                      PV: ${building?.hp || 0}<br>
                      Défense: ${building?.defense || 0}<br>
                      Membres: ${building?.members?.length || 0}`;
        }
        
        tooltip.innerHTML = content;
        tooltip.style.display = 'block';
        tooltip.style.left = (event.clientX + 10) + 'px';
        tooltip.style.top = (event.clientY + 10) + 'px';
    }
    
    hideTooltip() {
        document.getElementById('tooltip').style.display = 'none';
    }
    
    inspectEntity(x, y, type, id) {
        const detailsDiv = document.getElementById('selection-info');
        
        if (type === 'character') {
            const character = this.world.characters.find(c => c.id === parseInt(id));
            if (character) {
                this.selectedEntity = character;
                
                let details = `
                    <h3>${character.name}</h3>
                    <p><strong>Race:</strong> ${character.race}</p>
                    <p><strong>Peau:</strong> ${character.skin}</p>
                    <p><strong>Bronzage:</strong> ${character.tan}/10</p>
                    <p><strong>État:</strong> ${character.infected ? 'Infecté' : 'Sain'}</p>
                    <p><strong>PV:</strong> ${character.hp}</p>
                    <p><strong>Jours:</strong> ${character.daysAlive}</p>
                    <p><strong>Enfants:</strong> ${character.children || 0}</p>
                    <p><strong>Victimes:</strong> ${character.kills || 0}</p>
                    <p><strong>Faction:</strong> ${character.faction}</p>
                    <p><strong>Base:</strong> ${character.group ? 'Oui' : 'Non'}</p>
                `;
                
                if (character.specialTraits) {
                    details += `<hr><h4>Traits Spéciaux</h4>`;
                    if (character.specialTraits.isMariaLineage) {
                        details += `<p><strong>📜 Lignée de Maria:</strong> Oui</p>`;
                        details += `<p><strong>⚔️ Agressivité:</strong> ${Math.round(character.specialTraits.aggressionLevel * 100)}%</p>`;
                        details += `<p><strong>🤝 Diplomatie:</strong> ${Math.round(character.specialTraits.diplomacySkill * 100)}%</p>`;
                        details += `<p><strong>🗣️ Communications Chevalier Gris:</strong> ${character.specialTraits.greyKnightCommunicationAttempts}</p>`;
                    }
                    if (character.specialTraits.isKarlLineage) {
                        details += `<p><strong>📜 Lignée de Karl:</strong> Oui</p>`;
                        if (character.specialTraits.daysSinceInfection !== null) {
                            details += `<p><strong>🦠 Jours depuis infection:</strong> ${character.specialTraits.daysSinceInfection}</p>`;
                        }
                    }
                }
                
                const greyKnight = this.world.getGreyKnight();
                if (greyKnight && (character.specialTraits?.isMariaLineage || character.specialTraits?.isKarlLineage)) {
                    details += `<button onclick="window.game.communicateWithGreyKnight(${character.id})">[D] Communiquer avec le Chevalier Gris</button>`;
                }
                
                detailsDiv.innerHTML = details;
                document.getElementById('character-details').classList.remove('hidden');
            }
        }
    }
    
    toggleSimulation() {
        if (this.simulation.isRunning) {
            this.simulation.stop();
            this.addToLog("Simulation arrêtée", 'system');
        } else {
            this.simulation.start();
            this.addToLog("Simulation démarrée", 'system');
        }
        this.updateUI();
    }
    
    generateWorld() {
        this.world.generateWorld();
        this.renderWorld();
        this.addToLog("Nouveau monde généré", 'system');
    }
    
    addCharacters(count = 5) {
        this.world.generateCharacters(count);
        this.renderWorld();
        this.addToLog(`${count} personnages ajoutés`, 'system');
    }
    
    addGems(count = 2) {
        this.world.generateGems(count);
        this.renderWorld();
        this.addToLog(`${count} Gemmes ajoutées`, 'system');
    }
    
    centerOnCharacter() {
        if (this.selectedEntity) {
            this.followingCharacter = this.selectedEntity;
            this.world.centerOn(this.selectedEntity.x, this.selectedEntity.y);
            this.renderWorld();
            this.addToLog(`Suivi de ${this.selectedEntity.name}`, 'info');
        }
    }
    
    showStats() {
        const stats = this.simulation.stats;
        const details = `
            <h3>📊 STATISTIQUES DÉTAILLÉES</h3>
            <p><strong>Population totale:</strong> ${stats.totalCharacters}</p>
            <p><strong>Humains:</strong> ${stats.humans}</p>
            <p><strong>Infectés:</strong> ${stats.infected}</p>
            <p><strong>Peau foncée:</strong> ${stats.darkSkinned}</p>
            <p><strong>Bronzés:</strong> ${stats.tanned}</p>
            <p><strong>Gemmes actives:</strong> ${stats.gems}</p>
            <p><strong>Bases humaines:</strong> ${stats.basesHuman}</p>
            <p><strong>Bases infectées:</strong> ${stats.basesInfected}</p>
            <p><strong>Lignée Maria:</strong> ${stats.mariaLineage}</p>
            <p><strong>Lignée Karl:</strong> ${stats.karlLineage}</p>
            <p><strong>Chevalier Gris:</strong> ${stats.greyKnightAppeared ? 'Apparu' : 'Pas encore'}</p>
            <p><strong>Victimes du Chevalier Gris:</strong> ${stats.greyKnightKills}</p>
            <p><strong>Gemmes détruites:</strong> ${stats.gemsDestroyed}</p>
            <p><strong>Naissances:</strong> ${stats.totalBirths}</p>
            <hr>
            <p><strong>Jour:</strong> ${this.world.currentDay}</p>
            <p><strong>Phase:</strong> ${this.universe.getPhase(this.world.currentPhase).name}</p>
        `;
        
        document.getElementById('selection-info').innerHTML = details;
    }
    
    speedUp() {
        this.simulation.speedUp();
        this.addToLog(`Vitesse: ${this.simulation.speed}x`, 'system');
    }
    
    speedDown() {
        this.simulation.speedDown();
        this.addToLog(`Vitesse: ${this.simulation.speed}x`, 'system');
    }
    
    saveWorld() {
        const saveData = {
            world: this.world.world,
            characters: this.world.characters,
            objects: this.world.objects,
            buildings: this.world.buildings,
            currentDay: this.world.currentDay,
            history: this.simulation.eventLog,
            stats: this.simulation.stats
        };
        
        localStorage.setItem('saga_world_save', JSON.stringify(saveData));
        this.addToLog("Monde sauvegardé", 'system');
    }
    
    loadWorld() {
        const saveData = localStorage.getItem('saga_world_save');
        if (saveData) {
            const data = JSON.parse(saveData);
            
            this.world.world = data.world;
            this.world.characters = data.characters;
            this.world.objects = data.objects;
            this.world.buildings = data.buildings || [];
            this.world.currentDay = data.currentDay;
            this.simulation.eventLog = data.history;
            this.simulation.stats = data.stats;
            
            // S'assurer que tous les personnages ont une mémoire et des traits spéciaux
            this.world.characters.forEach(character => {
                if (!character.memory) {
                    character.memory = [];
                }
                if (!character.specialTraits) {
                    character.specialTraits = {
                        isMariaLineage: this.universe.isMariaLineage(character.name),
                        isKarlLineage: this.universe.isKarlLineage(character.name),
                        aggressionLevel: 0.2,
                        diplomacySkill: 0.3,
                        greyKnightRelation: 'neutral',
                        greyKnightCommunicationAttempts: 0,
                        daysSinceInfection: null
                    };
                }
            });
            
            this.renderWorld();
            this.updateUI();
            this.addToLog("Monde chargé", 'system');
        } else {
            this.addToLog("Aucune sauvegarde trouvée", 'warning');
        }
    }
    
    toggleGrid() {
        this.world.showGrid = !this.world.showGrid;
        this.renderWorld();
    }
    
    zoomIn() {
        this.world.zoomIn();
        this.renderWorld();
    }
    
    zoomOut() {
        this.world.zoomOut();
        this.renderWorld();
    }
    
    addToLog(message, type = 'info') {
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry event-${type}`;
        logEntry.innerHTML = `<span class="day">Jour ${this.world.currentDay}:</span> ${message}`;
        
        const logContainer = document.getElementById('live-events');
        logContainer.insertBefore(logEntry, logContainer.firstChild);
        
        if (logContainer.children.length > 50) {
            logContainer.removeChild(logContainer.lastChild);
        }
    }
    
    showHelp() {
        const help = `
            <h3>❓ AIDE - TOUCHES RACCOURCIS</h3>
            <p><strong>Simulation:</strong></p>
            <ul>
                <li><kbd>ESPACE</kbd> : Démarrer/Arrêter la simulation</li>
                <li><kbd>+</kbd> : Accélérer la simulation</li>
                <li><kbd>-</kbd> : Ralentir la simulation</li>
                <li><kbd>M</kbd> : Générer un nouveau monde</li>
                <li><kbd>C</kbd> : Ajouter des personnages</li>
                <li><kbd>G</kbd> : Ajouter des Gemmes</li>
            </ul>
            <p><strong>Navigation:</strong></p>
            <ul>
                <li><kbd>F</kbd> : Suivre le personnage sélectionné</li>
                <li><kbd>CLIC</kbd> sur un élément : Inspecter</li>
                <li><kbd>SURVOL</kbd> : Voir les infos de l'élément</li>
                <li><kbd>Z+</kbd>/<kbd>Z-</kbd> : Zoom/Dézoom</li>
            </ul>
            <p><strong>Spécial:</strong></p>
            <ul>
                <li><kbd>D</kbd> : Communiquer avec le Chevalier Gris (si lignée Maria/Karl)</li>
                <li><kbd>L</kbd> : Voir les statistiques détaillées</li>
                <li><kbd>CTRL+S</kbd> : Sauvegarder le monde</li>
                <li><kbd>CTRL+L</kbd> : Charger un monde</li>
            </ul>
            <hr>
            <p><strong>Easter Eggs:</strong></p>
            <ul>
                <li>📜 <strong>Lignée Maria</strong> : +50% PV, très agressive contre les infectés</li>
                <li>🦠 <strong>Lignée Karl</strong> : Infecté au jour 3, veut tuer les foncés/bronzés</li>
                <li>⚔️ <strong>Chevalier Gris</strong> : Apparaît au jour 10, 30% de chance d'avoir une rancune envers les Néantiens</li>
                <li>👑 <strong>L'enfant de l'enfant de Maria</strong> : Peut combattre le Chevalier Gris</li>
            </ul>
        `;
        
        document.getElementById('selection-info').innerHTML = help;
    }
    
    communicateWithGreyKnight(characterId) {
        const character = this.world.characters.find(c => c.id === characterId);
        if (character) {
            character.behavior = 'communicate_grey_knight';
            this.addToLog(`${character.name} tente de communiquer avec le Chevalier Gris...`, 'diplomacy');
        }
    }
}

let game;

document.addEventListener('DOMContentLoaded', function() {
    game = new Game();
    window.game = game;
});