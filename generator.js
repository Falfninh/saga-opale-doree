class WorldGenerator {
    constructor(universe) {
        this.universe = universe;
        this.width = 60;
        this.height = 30;
        this.world = [];
        this.characters = [];
        this.objects = [];
        this.buildings = [];
        this.groups = [];
        this.sunlightZones = [];
        this.history = [];
        this.currentDay = 1;
        this.currentPhase = 1;
        
        this.viewport = {
            x: 0,
            y: 0,
            width: 60,
            height: 30,
            zoom: 1.0
        };
        
        this.followingCharacter = null;
        this.showGrid = false;
        
        this.greyKnightAdded = false;
        this.greyKnightSpawnDay = 10;
    }
    
    generateWorld() {
        this.world = [];
        this.sunlightZones = [];
        this.buildings = [];
        this.groups = [];
        this.greyKnightAdded = false;
        
        for (let y = 0; y < this.height; y++) {
            let row = [];
            for (let x = 0; x < this.width; x++) {
                let noise = Math.sin(x * 0.1) + Math.sin(y * 0.1) + Math.random() * 0.5;
                
                if (noise > 1.2) row.push('^');
                else if (noise > 0.8) row.push('♣');
                else if (noise > 0.3) row.push('.');
                else if (noise > -0.2) row.push('~');
                else row.push('.');
                
                if (row[x] === '.' || row[x] === '^') {
                    if (Math.random() < 0.3) {
                        this.sunlightZones.push({x, y});
                    }
                }
            }
            this.world.push(row);
        }
        
        for (let i = 0; i < 3; i++) {
            let x = Math.floor(Math.random() * this.width);
            let y = Math.floor(Math.random() * this.height);
            if (this.isWalkable(x, y)) {
                this.world[y][x] = i === 0 ? '🛡️' : '💀';
                this.buildings.push({
                    x, y,
                    type: i === 0 ? 'human_base' : 'infected_base',
                    faction: i === 0 ? 'human' : 'infected',
                    hp: 100,
                    defense: 10,
                    members: []
                });
            }
        }
        
        return this.world;
    }
    
    generateCharacters(count = 10) {
        for (let i = 0; i < count; i++) {
            const race = this.getRandomRaceForPhase();
            const skin = race === 'gemmien' || race === 'neantien' ? 'clair' : 
                        Math.random() > 0.5 ? 'clair' : 'fonce';
            
            const pos = this.findEmptyPosition();
            if (!pos) continue;
            
            const name = this.universe.getRandomName(race);
            const isMaria = name === "Maria" || this.universe.isMariaLineage(name);
            const isKarl = name === "Karl" || this.universe.isKarlLineage(name);
            
            const character = {
                id: this.characters.length + 1,
                name: name,
                race: race,
                skin: skin,
                x: pos.x,
                y: pos.y,
                hp: isMaria ? 150 : 100,
                maxHp: isMaria ? 150 : 100,
                tan: skin === 'fonce' ? 5 : Math.floor(Math.random() * 3),
                maxTan: 10,
                infectionResistance: skin === 'fonce' ? 0.8 : 0.5,
                infected: race === 'gemmien' || race === 'neantien',
                infectionLevel: race === 'gemmien' || race === 'neantien' ? 100 : 0,
                alive: true,
                behavior: this.universe.getRace(race).behavior || 'wander',
                target: null,
                memory: [],
                inventory: [],
                daysAlive: 0,
                kills: 0,
                infectionsCaused: 0,
                children: 0,
                mate: null,
                lastReproduction: 0,
                faction: race === 'gemmien' || race === 'neantien' ? 'infected' : 'human',
                group: null,
                specialTraits: {
                    isMariaLineage: isMaria,
                    isKarlLineage: isKarl,
                    aggressionLevel: isMaria ? 0.8 : 0.2,
                    diplomacySkill: isMaria ? 0.7 : 0.3,
                    daysSinceInfection: isKarl ? 0 : null,
                    greyKnightRelation: 'neutral',
                    greyKnightCommunicationAttempts: 0
                }
            };
            
            this.assignToBase(character);
            this.characters.push(character);
        }
        
        return this.characters;
    }
    
    assignToBase(character) {
        let closestBase = null;
        let minDist = Infinity;
        
        for (const base of this.buildings) {
            if (base.faction === character.faction) {
                const dist = Math.sqrt(
                    Math.pow(character.x - base.x, 2) + 
                    Math.pow(character.y - base.y, 2)
                );
                if (dist < minDist) {
                    minDist = dist;
                    closestBase = base;
                }
            }
        }
        
        if (closestBase && minDist < 20) {
            character.group = closestBase;
            closestBase.members.push(character.id);
        }
    }
    
    generateGems(count = 5) {
        for (let i = 0; i < count; i++) {
            const pos = this.findEmptyPosition();
            if (!pos) continue;
            
            this.objects.push({
                id: `gem_${Date.now()}_${i}`,
                type: 'gem',
                x: pos.x,
                y: pos.y,
                behavior: 'infect_and_call',
                movementCooldown: 0,
                crawlsOn: Math.floor(Math.random() * 3) + 1,
                infectionPower: Math.floor(Math.random() * 3) + 1,
                calledHelp: false,
                helpCooldown: 0
            });
        }
    }
    
    getRandomRaceForPhase() {
        const races = ['humain', 'gemmien', 'neantien', 'elvarlinne', 'gorbien', 'torque'];
        const weights = {
            'phase1': [0.6, 0.2, 0.1, 0.05, 0.025, 0.025],
            'phase2': [0.3, 0.2, 0.2, 0.1, 0.1, 0.1],
            'phase3': [0.4, 0.1, 0.1, 0.15, 0.125, 0.125],
            'phase4': [0.5, 0.1, 0.1, 0.1, 0.1, 0.1]
        };
        
        const phaseKey = `phase${this.currentPhase}`;
        const weightArray = weights[phaseKey] || weights.phase1;
        
        let rand = Math.random();
        let sum = 0;
        for (let i = 0; i < races.length; i++) {
            sum += weightArray[i];
            if (rand <= sum) return races[i];
        }
        
        return 'humain';
    }
    
    findEmptyPosition() {
        let attempts = 0;
        while (attempts < 100) {
            const x = Math.floor(Math.random() * this.width);
            const y = Math.floor(Math.random() * this.height);
            
            if (this.isWalkable(x, y) && !this.isOccupied(x, y)) {
                return {x, y};
            }
            attempts++;
        }
        return null;
    }
    
    isWalkable(x, y) {
        if (!this.isInBounds(x, y)) return false;
        const terrain = this.world[y][x];
        return terrain !== '~' && terrain !== '^';
    }
    
    isOccupied(x, y) {
        for (const char of this.characters) {
            if (char.alive && char.x === x && char.y === y) return true;
        }
        
        for (const obj of this.objects) {
            if (obj.x === x && obj.y === y) return true;
        }
        
        for (const building of this.buildings) {
            if (building.x === x && building.y === y) return true;
        }
        
        return false;
    }
    
    isInBounds(x, y) {
        return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }
    
    getCell(x, y) {
        if (!this.isInBounds(x, y)) return null;
        return this.world[y][x];
    }
    
    getCharacterAt(x, y) {
        return this.characters.find(char => 
            char.alive && char.x === x && char.y === y
        );
    }
    
    getObjectAt(x, y) {
        return this.objects.find(obj => obj.x === x && obj.y === y);
    }
    
    getBuildingAt(x, y) {
        return this.buildings.find(b => b.x === x && b.y === y);
    }
    
    isSunlightZone(x, y) {
        return this.sunlightZones.some(zone => zone.x === x && zone.y === y);
    }
    
    getGreyKnight() {
        return this.objects.find(obj => obj.type === 'grey_knight');
    }
    
    getBaseForFaction(faction) {
        return this.buildings.filter(b => b.faction === faction);
    }
    
    createBuilding(x, y, type, faction) {
        const building = {
            x, y,
            type: type,
            faction: faction,
            hp: 100,
            defense: 10,
            members: []
        };
        
        this.buildings.push(building);
        this.world[y][x] = faction === 'human' ? '🛡️' : '💀';
        
        return building;
    }
    
    damageBuilding(x, y, damage) {
        const building = this.getBuildingAt(x, y);
        if (building) {
            building.hp -= damage;
            if (building.hp <= 0) {
                this.world[building.y][building.x] = '.';
                this.buildings = this.buildings.filter(b => b !== building);
                return true;
            }
        }
        return false;
    }
    
    moveCharacter(character, dx, dy) {
        const newX = character.x + dx;
        const newY = character.y + dy;
        
        if (this.isInBounds(newX, newY) && 
            this.isWalkable(newX, newY) && 
            !this.isOccupied(newX, newY)) {
            
            const building = this.getBuildingAt(newX, newY);
            if (building && building.faction !== character.faction) {
                return false;
            }
            
            character.x = newX;
            character.y = newY;
            return true;
        }
        return false;
    }
    
    moveObject(obj, dx, dy) {
        const newX = obj.x + dx;
        const newY = obj.y + dy;
        
        if (this.isInBounds(newX, newY) && this.isWalkable(newX, newY)) {
            const building = this.getBuildingAt(newX, newY);
            if (building) {
                return false;
            }
            
            obj.x = newX;
            obj.y = newY;
            return true;
        }
        return false;
    }
    
    renderWorld() {
        let result = "";
        
        const startX = this.viewport.x;
        const startY = this.viewport.y;
        const endX = Math.min(startX + this.viewport.width, this.width);
        const endY = Math.min(startY + this.viewport.height, this.height);
        
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const building = this.getBuildingAt(x, y);
                if (building) {
                    const symbol = building.faction === 'human' ? '🛡️' : '💀';
                    const color = building.faction === 'human' ? '#00FF00' : '#FF0000';
                    result += `<span class="building" style="color:${color}" 
                              data-x="${x}" data-y="${y}" data-type="building" data-faction="${building.faction}">${symbol}</span>`;
                }
                else if (this.getCharacterAt(x, y)) {
                    const character = this.getCharacterAt(x, y);
                    const race = this.universe.getRace(character.race);
                    const color = character.tan >= 8 ? '#FF4500' : 
                                  character.skin === 'fonce' ? '#8B4513' : race.color;
                    result += `<span class="entity" style="color:${color}" 
                              data-x="${x}" data-y="${y}" data-type="character" data-id="${character.id}">${race.symbol}</span>`;
                }
                else if (this.getObjectAt(x, y)) {
                    const object = this.getObjectAt(x, y);
                    const objType = this.universe.objects[object.type];
                    result += `<span class="object" style="color:${objType.color}" 
                              data-x="${x}" data-y="${y}" data-type="object" data-id="${object.id}">${objType.symbol}</span>`;
                }
                else if (this.isSunlightZone(x, y)) {
                    const sunlight = this.universe.objects.sunlight;
                    result += `<span class="sunlight" style="color:${sunlight.color}" 
                              data-x="${x}" data-y="${y}">${sunlight.symbol}</span>`;
                }
                else {
                    const terrain = this.universe.terrain[this.world[y][x]];
                    result += `<span class="terrain" style="color:${terrain.color}" 
                              data-x="${x}" data-y="${y}">${this.world[y][x]}</span>`;
                }
                
                if (this.showGrid) {
                    result += ' ';
                }
            }
            result += '\n';
        }
        
        return result;
    }
    
    centerOn(x, y) {
        this.viewport.x = Math.max(0, Math.min(x - Math.floor(this.viewport.width / 2), this.width - this.viewport.width));
        this.viewport.y = Math.max(0, Math.min(y - Math.floor(this.viewport.height / 2), this.height - this.viewport.height));
    }
    
    zoomIn() {
        this.viewport.zoom = Math.min(3.0, this.viewport.zoom * 1.2);
        this.viewport.width = Math.floor(60 / this.viewport.zoom);
        this.viewport.height = Math.floor(30 / this.viewport.zoom);
    }
    
    zoomOut() {
        this.viewport.zoom = Math.max(0.5, this.viewport.zoom / 1.2);
        this.viewport.width = Math.floor(60 / this.viewport.zoom);
        this.viewport.height = Math.floor(30 / this.viewport.zoom);
    }
}