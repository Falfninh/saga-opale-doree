class Simulation {
    constructor(worldGenerator, aiEngine) {
        this.world = worldGenerator;
        this.ai = aiEngine;
        
        this.isRunning = false;
        this.speed = 1;
        this.interval = null;
        this.eventLog = [];
        this.maxEvents = 50;
        
        this.stats = {
            totalCharacters: 0,
            humans: 0,
            infected: 0,
            tanned: 0,
            darkSkinned: 0,
            gems: 0,
            greyKnightKills: 0,
            gemsDestroyed: 0,
            basesHuman: 0,
            basesInfected: 0,
            totalDeaths: 0,
            totalBirths: 0,
            daysSurvived: 0,
            mariaLineage: 0,
            karlLineage: 0,
            greyKnightAppeared: false
        };
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.run();
        
        this.interval = setInterval(() => {
            if (this.isRunning) {
                this.run();
            }
        }, 1000 / this.speed);
    }
    
    stop() {
        this.isRunning = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }
    
    run() {
        this.ai.update();
        this.updateStats();
        
        const newEvents = this.world.history.slice(-5);
        newEvents.forEach(event => {
            this.addEvent(event);
        });
        this.world.history = [];
        
        if (Math.random() < 0.1) {
            this.generateRandomEvent();
        }
    }
    
    updateStats() {
        const chars = this.world.characters;
        
        this.stats.totalCharacters = chars.length;
        this.stats.humans = chars.filter(c => !c.infected).length;
        this.stats.infected = chars.filter(c => c.infected).length;
        this.stats.tanned = chars.filter(c => c.tan >= 5).length;
        this.stats.darkSkinned = chars.filter(c => c.skin === 'fonce').length;
        this.stats.gems = this.world.objects.filter(o => o.type === 'gem').length;
        this.stats.basesHuman = this.world.buildings.filter(b => b.faction === 'human').length;
        this.stats.basesInfected = this.world.buildings.filter(b => b.faction === 'infected').length;
        this.stats.mariaLineage = chars.filter(c => c.specialTraits?.isMariaLineage).length;
        this.stats.karlLineage = chars.filter(c => c.specialTraits?.isKarlLineage).length;
        this.stats.greyKnightAppeared = this.world.greyKnightAdded;
        
        const greyKnight = this.world.getGreyKnight();
        if (greyKnight) {
            this.stats.greyKnightKills = greyKnight.kills || 0;
            this.stats.gemsDestroyed = greyKnight.gemsDestroyed || 0;
        }
        
        this.stats.totalBirths = chars.reduce((sum, c) => sum + (c.children || 0), 0);
    }
    
    addEvent(event) {
        this.eventLog.unshift({
            day: event.day || this.world.currentDay,
            text: event.event,
            type: event.type || 'info'
        });
        
        if (this.eventLog.length > this.maxEvents) {
            this.eventLog.pop();
        }
    }
    
    generateRandomEvent() {
        const events = [
            {
                condition: () => this.stats.basesHuman > 0 && this.stats.basesInfected > 0,
                templates: [
                    "Les humains préparent une attaque contre une base infectée!",
                    "Les infectés rassemblent leurs forces pour assiéger une base humaine.",
                    "Une trêve fragile semble s'installer entre humains et infectés."
                ]
            },
            {
                condition: () => this.stats.gems > 3,
                templates: [
                    "Un essaim de Gemmes a été repéré dans la région!",
                    "Les Gemmes semblent coordonner leurs mouvements...",
                    "Une Gemme géante a été aperçue au loin."
                ]
            },
            {
                condition: () => this.world.getGreyKnight(),
                templates: [
                    "Le Chevalier Gris a été vu errant dans les terres désolées.",
                    "Une rumeur court: le Chevalier Gris chercherait quelque chose...",
                    "La présence du Chevalier Gris fait régner la terreur."
                ]
            },
            {
                condition: () => this.stats.tanned > 5,
                templates: [
                    "Les bronzés ont formé une communauté pour résister aux infections!",
                    "Une nouvelle technique de bronzage a été découverte.",
                    "Les bronzés partagent leurs connaissances sur la résistance."
                ]
            },
            {
                condition: () => this.stats.mariaLineage > 0,
                templates: [
                    "La légende de la lignée Maria se répand dans tout le monde!",
                    "Les descendants de Maria semblent avoir une force particulière...",
                    "On dit que les descendants de Maria peuvent communiquer avec le Chevalier Gris."
                ]
            },
            {
                condition: () => this.stats.karlLineage > 0,
                templates: [
                    "La lignée maudite de Karl continue de se propager...",
                    "Les descendants de Karl semblent particulièrement vulnérables à l'infection.",
                    "La malédiction de Karl pèse sur sa descendance."
                ]
            }
        ];
        
        const validEvents = events.filter(e => e.condition());
        if (validEvents.length > 0) {
            const event = validEvents[Math.floor(Math.random() * validEvents.length)];
            const template = event.templates[Math.floor(Math.random() * event.templates.length)];
            
            this.addEvent({
                day: this.world.currentDay,
                event: template,
                type: 'world_event'
            });
        }
    }
    
    getEventLogHTML() {
        return this.eventLog.map(event => {
            const typeClass = `event-${event.type}`;
            return `<div class="log-entry ${typeClass}">
                <span class="day">Jour ${event.day}:</span> ${event.text}
            </div>`;
        }).join('');
    }
    
    speedUp() {
        this.speed = Math.min(10, this.speed * 2);
        this.updateInterval();
    }
    
    speedDown() {
        this.speed = Math.max(0.25, this.speed / 2);
        this.updateInterval();
    }
    
    updateInterval() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = setInterval(() => {
                if (this.isRunning) {
                    this.run();
                }
            }, 1000 / this.speed);
        }
    }
}