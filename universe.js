class Universe {
    constructor() {
        this.phases = [
            { id: 1, name: "L'INVASION", year: 1927, desc: "Découverte des Opales Dorées en Pologne" },
            { id: 2, name: "L'EMPIRE", year: 3027, desc: "Société médiévale dans une nouvelle réalité" },
            { id: 3, name: "LA TRAGÉDIE DE KAIZEN", year: 4500, desc: "Création et chute de Kaizen" },
            { id: 4, name: "L'HÉRITAGE", year: 5200, desc: "Quête d'Édouard Azartia" }
        ];
        
        this.races = {
            humain: { 
                symbol: 'H', 
                color: '#FFFFFF',
                infected: false,
                canTan: true,
                movement: 1,
                reproductionRate: 0.05,
                groupBehavior: true
            },
            gemmien: { 
                symbol: 'G', 
                color: '#FFD700',
                infected: true,
                canTan: false,
                movement: 2,
                reproductionRate: 0.02,
                behavior: 'hunt_dark_skinned'
            },
            neantien: { 
                symbol: 'N', 
                color: '#8A2BE2',
                infected: true,
                canTan: false,
                movement: 1,
                reproductionRate: 0.03,
                behavior: 'hunt_dark_skinned'
            },
            elvarlinne: { 
                symbol: 'E', 
                color: '#98FB98',
                infected: false,
                canTan: true,
                movement: 2,
                reproductionRate: 0.03,
                groupBehavior: true
            },
            gorbien: { 
                symbol: 'O', 
                color: '#FF4500',
                infected: false,
                canTan: false,
                movement: 1,
                reproductionRate: 0.04
            },
            torque: { 
                symbol: 'T', 
                color: '#008000',
                infected: false,
                canTan: false,
                movement: 1,
                reproductionRate: 0.04
            }
        };
        
        this.objects = {
            gem: {
                symbol: 'g',
                color: '#FF69B4',
                movement: 1,
                behavior: 'infect_and_call'
            },
            grey_knight: {
                symbol: 'K',
                color: '#808080',
                movement: 3,
                behavior: 'hunt_infected_and_gems',
                unique: true,
                aggressionLevel: 0.5,
                neantienGrudge: Math.random() < 0.3
            },
            sunlight: {
                symbol: '☀',
                color: '#FFD700',
                movement: 0
            },
            base_human: {
                symbol: '🏠',
                color: '#FFD700',
                type: 'base',
                faction: 'human'
            },
            base_infected: {
                symbol: '🏚️',
                color: '#8A2BE2',
                type: 'base',
                faction: 'infected'
            }
        };
        
        this.terrain = {
            '.': { name: 'Plaine', color: '#8B7355', walkable: true, sunlight: 0.7 },
            '♣': { name: 'Forêt', color: '#228B22', walkable: true, sunlight: 0.3 },
            '^': { name: 'Montagne', color: '#808080', walkable: false, sunlight: 1.0 },
            '~': { name: 'Eau', color: '#1E90FF', walkable: false, sunlight: 1.0 },
            '#': { name: 'Ville', color: '#A9A9A9', walkable: true, sunlight: 0.5 },
            '☠': { name: 'Corrompu', color: '#8B008B', walkable: true, sunlight: 0.1 },
            '🛡️': { name: 'Base Humaine', color: '#00FF00', walkable: true, sunlight: 0.8 },
            '💀': { name: 'Base Infectée', color: '#FF0000', walkable: true, sunlight: 0.2 }
        };
        
        this.buildings = {
            human: {
                wall: { symbol: '▓', defense: 10, hp: 100 },
                tower: { symbol: '▲', defense: 15, hp: 80 },
                gate: { symbol: '∩', defense: 5, hp: 60 }
            },
            infected: {
                corruption: { symbol: '☠', defense: 8, hp: 90 },
                nest: { symbol: '🕸️', defense: 12, hp: 70 },
                spawn: { symbol: '🌀', defense: 6, hp: 50 }
            }
        };
        
        this.names = {
            humain: [
                "Jan", "Karl", "Anna", "Maria", "Wilhelm", "Sophie", "Thomas", "Elsa", "Hans", "Friedrich",
                "Lena", "Klaus", "Greta", "Otto", "Helga", "Franz", "Ingrid", "Wolfgang", "Ursula", "Heinrich",
                "Marta", "Josef", "Clara", "Rudolf", "Hilda", "Max", "Erika", "Ernst", "Berta", "Walter"
            ],
            gemmien: [
                "Aurel", "Solarius", "Lumina", "Radiance", "Lux", "Brill", "Shimmer", "Glitter", "Spark", "Glimmer",
                "Twinkle", "Sheen", "Luster", "Glow", "Dazzle", "Scintilla", "Coruscate", "Effulgent", "Resplendent", "Incandescent",
                "Iridescent", "Opalescent", "Phosphorescent", "Lambent", "Beaming", "Fulgent", "Refulgent", "Agleam", "Aglow", "Alight"
            ],
            neantien: [
                "Umbra", "Noctis", "Tenebra", "Shadow", "Dusk", "Gloom", "Shade", "Obscura", "Eclipse", "Penumbra",
                "Crepuscule", "Nightshade", "Gloaming", "Twilight", "Murk", "Dim", "Somber", "Stygian", "Cimmerian", "Tenebrous",
                "Caliginous", "Sable", "Pitch", "Obsidian", "Ebon", "Jet", "Onyx", "Raven", "Ink", "Midnight"
            ],
            elvarlinne: [
                "Aelar", "Ilthir", "Lirael", "Yavanna", "Elowen", "Faelan", "Thranduil", "Galadriel", "Celeborn", "Arwen",
                "Legolas", "Eowyn", "Aragorn", "Faramir", "Boromir", "Gandalf", "Saruman", "Radagast", "Beorn", "Bard",
                "Thorin", "Bilbo", "Frodo", "Samwise", "Merry", "Pippin", "Gimli", "Elrond", "Isildur", "Gil-galad"
            ],
            gorbien: [
                "Grik", "Nog", "Snag", "Glob", "Droog", "Zog", "Bolg", "Drog", "Grog", "Mog",
                "Snog", "Throg", "Vog", "Wog", "Yog", "Brog", "Crog", "Flog", "Hog", "Jog",
                "Klog", "Log", "Pog", "Rog", "Slog", "Tog", "Ulg", "Vlag", "Wug", "Zug"
            ],
            torque: [
                "Grom", "Thrak", "Mog", "Krush", "Bash", "Gash", "Smash", "Crush", "Slash", "Thrash",
                "Mash", "Hash", "Lash", "Dash", "Flash", "Splash", "Clash", "Trash", "Plash", "Brash",
                "Gnash", "Quash", "Squash", "Thresh", "Fresh", "Mesh", "Flesh", "Nesh", "Pesh", "Resh"
            ]
        };
    }
    
    getPhase(id) {
        return this.phases.find(p => p.id === id) || this.phases[0];
    }
    
    getRace(name) {
        return this.races[name] || this.races.humain;
    }
    
    getRandomName(race) {
        return this.names[race][Math.floor(Math.random() * this.names[race].length)];
    }
    
    isMariaLineage(name) {
        return name.includes("Maria") || 
               name.includes("l'enfant de Maria") || 
               name.includes("l'enfant de l'enfant de Maria") ||
               name.startsWith("Enfant de Maria") ||
               name.includes("descendant de Maria");
    }
    
    isKarlLineage(name) {
        return name.includes("Karl") || 
               name.includes("l'enfant de Karl") ||
               name.startsWith("Enfant de Karl");
    }
    
    generateChildName(parent1, parent2) {
        const isMaria1 = this.isMariaLineage(parent1.name);
        const isMaria2 = this.isMariaLineage(parent2.name);
        const isKarl1 = this.isKarlLineage(parent1.name);
        const isKarl2 = this.isKarlLineage(parent2.name);
        
        if (isMaria1 || isMaria2) {
            const parentName = isMaria1 ? parent1.name : parent2.name;
            if (parentName.includes("l'enfant de l'enfant de Maria")) {
                return `descendant de Maria ${Math.floor(Math.random() * 1000)}`;
            } else if (parentName.includes("l'enfant de Maria")) {
                return `l'enfant de l'enfant de Maria`;
            } else if (parentName.includes("Maria")) {
                return `l'enfant de Maria`;
            }
        }
        
        if (isKarl1 || isKarl2) {
            const parentName = isKarl1 ? parent1.name : parent2.name;
            if (parentName.includes("l'enfant de Karl")) {
                return `l'enfant de l'enfant de Karl`;
            } else if (parentName.includes("Karl")) {
                return `l'enfant de Karl`;
            }
        }
        
        return this.getRandomName(parent1.race);
    }
}