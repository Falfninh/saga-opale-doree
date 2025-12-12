class AIEngine {
    constructor(worldGenerator) {
        this.world = worldGenerator;
        this.universe = worldGenerator.universe;
    }
    
    update() {
        this.world.currentDay++;
        
        if (this.world.currentDay >= 10 && !this.world.greyKnightAdded) {
            this.spawnGreyKnight();
        }
        
        for (const character of this.world.characters) {
            if (character.alive) {
                this.updateCharacter(character);
            }
        }
        
        for (const object of this.world.objects) {
            this.updateObject(object);
        }
        
        this.handleInteractions();
        this.handleReproduction();
        this.handleGroupsAndBases();
        this.cleanupDead();
    }
    
    spawnGreyKnight() {
        const pos = this.world.findEmptyPosition();
        if (pos) {
            const greyKnight = {
                id: 'grey_knight',
                type: 'grey_knight',
                x: pos.x,
                y: pos.y,
                hp: 1000,
                maxHp: 1000,
                behavior: 'hunt_infected_and_gems',
                kills: 0,
                gemsDestroyed: 0,
                movementCooldown: 0,
                decision: 'neutral',
                lastDecisionChange: 0,
                helpCooldown: 0,
                aggressionLevel: 0.5,
                neantienGrudge: Math.random() < 0.3,
                mariaLineageRelations: {},
                karlLineageRelations: {},
                diplomacyStatus: {
                    mariaDiplomacyActive: false,
                    karlDiplomacyActive: false,
                    lastDiplomacyChange: 0
                }
            };
            
            this.world.objects.push(greyKnight);
            this.world.greyKnightAdded = true;
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `Le Chevalier Gris apparaît dans le monde! ${greyKnight.neantienGrudge ? 'Il semble particulièrement hostile envers les Néantiens...' : ''}`,
                type: 'grey_knight'
            });
        }
    }
    
    updateCharacter(character) {
        character.daysAlive++;
        
        // Initialiser la mémoire si elle n'existe pas
        if (!character.memory) {
            character.memory = [];
        }
        
        if (character.name === "Karl" && character.daysAlive === 3 && !character.infected) {
            character.infected = true;
            character.infectionLevel = 100;
            character.race = 'gemmien';
            character.behavior = 'hunt_dark_skinned';
            character.faction = 'infected';
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `Karl a été infecté! Il devient maintenant un Gemmien.`,
                type: 'infection'
            });
        }
        
        if (character.specialTraits && character.specialTraits.isKarlLineage) {
            character.specialTraits.daysSinceInfection = (character.specialTraits.daysSinceInfection || 0) + 1;
        }
        
        if (!character.group && Math.random() < 0.01 && character.daysAlive > 5) {
            if (character.type !== 'grey_knight') {
                character.behavior = 'build_base';
                this.world.history.push({
                    day: this.world.currentDay,
                    event: `${character.name} décide de construire une base!`,
                    type: 'building'
                });
            }
        }
        
        this.updateTan(character);
        
        if (character.behavior === 'hunt_dark_skinned') {
            this.huntDarkSkinnedBehavior(character);
        } else if (character.behavior === 'build_base') {
            this.buildBaseBehavior(character);
        } else if (character.behavior === 'attack_base') {
            this.attackBaseBehavior(character);
        } else if (character.behavior === 'defend_base') {
            this.defendBaseBehavior(character);
        } else if (character.behavior === 'communicate_grey_knight') {
            this.communicateWithGreyKnightBehavior(character);
        } else {
            const raceData = this.universe.getRace(character.race);
            if (raceData.groupBehavior && character.faction === 'human') {
                this.groupBehavior(character);
            } else if (character.infected) {
                this.huntDarkSkinnedBehavior(character);
            } else {
                this.wanderBehavior(character);
            }
        }
        
        if (character.tan > 5 && character.infectionLevel > 0) {
            character.infectionLevel = Math.max(0, character.infectionLevel - character.tan * 0.1);
        }
        
        if (character.daysAlive > 365 * 80 && Math.random() < 0.01) {
            character.alive = false;
            this.world.history.push({
                day: this.world.currentDay,
                event: `${character.name} est mort de vieillesse.`,
                type: 'death'
            });
        }
    }
    
    huntDarkSkinnedBehavior(character) {
        if (!character.target || !character.target.alive || 
            (character.target.skin !== 'fonce' && character.target.tan < 5)) {
            character.target = this.findNearestTarget(character, 'dark_or_tanned');
        }
        
        if (character.target) {
            const distance = this.distance(character.x, character.y, character.target.x, character.target.y);
            
            if (distance <= 1) {
                this.attackTarget(character, character.target);
            } else {
                this.moveTowards(character, character.target.x, character.target.y);
            }
        } else {
            this.wanderBehavior(character);
        }
    }
    
    findNearestTarget(character, type) {
        let nearest = null;
        let minDist = Infinity;
        
        for (const target of this.world.characters) {
            if (!target.alive || target.id === character.id || target.infected === character.infected) continue;
            
            let isTarget = false;
            
            if (type === 'dark_or_tanned') {
                isTarget = target.skin === 'fonce' || target.tan >= 5;
            } else if (type === 'non_infected') {
                isTarget = !target.infected;
            } else if (type === 'infected') {
                isTarget = target.infected;
            }
            
            if (isTarget) {
                const dist = this.distance(character.x, character.y, target.x, target.y);
                if (dist < minDist && dist < 20) {
                    minDist = dist;
                    nearest = target;
                }
            }
        }
        
        return nearest;
    }
    
    attackTarget(attacker, target) {
        const baseDamage = 10;
        const defense = target.tan * 2;
        
        const damage = Math.max(1, baseDamage - defense);
        target.hp -= damage;
        
        this.world.history.push({
            day: this.world.currentDay,
            event: `${attacker.name} a attaqué ${target.name} et infligé ${damage} dégâts.`,
            type: 'combat'
        });
        
        if (target.hp <= 0) {
            target.alive = false;
            attacker.kills = (attacker.kills || 0) + 1;
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `${attacker.name} a tué ${target.name}!`,
                type: 'death'
            });
            
            if (target.skin === 'fonce' || target.tan >= 5) {
                // Initialiser la mémoire si elle n'existe pas
                if (!attacker.memory) {
                    attacker.memory = [];
                }
                attacker.memory.push(`tué_${target.name}_resistants`);
            }
        }
    }
    
    updateTan(character) {
        if (character.race === 'humain' || character.race === 'elvarlinne') {
            const isInSun = this.world.isSunlightZone(character.x, character.y);
            const terrain = this.world.getCell(character.x, character.y);
            
            if (isInSun && terrain === '.') {
                character.tan = Math.min(character.maxTan, character.tan + 0.3);
            } else if (isInSun) {
                character.tan = Math.min(character.maxTan, character.tan + 0.1);
            } else {
                character.tan = Math.max(0, character.tan - 0.05);
            }
        }
    }
    
    updateObject(object) {
        switch(object.type) {
            case 'gem':
                this.gemBehavior(object);
                break;
            case 'grey_knight':
                this.greyKnightBehavior(object);
                break;
        }
    }
    
    gemBehavior(gem) {
        if (gem.movementCooldown > 0) {
            gem.movementCooldown--;
            return;
        }
        
        const greyKnight = this.world.getGreyKnight();
        if (greyKnight) {
            const distToKnight = this.distance(gem.x, gem.y, greyKnight.x, greyKnight.y);
            if (distToKnight < 10) {
                this.moveAwayFrom(gem, greyKnight.x, greyKnight.y);
                gem.movementCooldown = gem.crawlsOn;
                return;
            }
        }
        
        let nearestHuman = null;
        let minDist = Infinity;
        
        for (const character of this.world.characters) {
            if (character.alive && !character.infected) {
                const dist = this.distance(gem.x, gem.y, character.x, character.y);
                if (dist < minDist && dist < 15) {
                    minDist = dist;
                    nearestHuman = character;
                }
            }
        }
        
        if (nearestHuman) {
            if ((nearestHuman.skin === 'fonce' || nearestHuman.tan >= 5) && !gem.calledHelp && gem.helpCooldown <= 0) {
                this.callForHelp(gem, nearestHuman);
                gem.calledHelp = true;
                gem.helpCooldown = 10;
            }
            
            if (minDist <= 1) {
                this.attemptInfection(nearestHuman, gem);
            } else {
                this.moveTowardsObject(gem, nearestHuman.x, nearestHuman.y);
            }
        } else {
            const directions = [
                {dx: 1, dy: 0}, {dx: -1, dy: 0},
                {dx: 0, dy: 1}, {dx: 0, dy: -1}
            ];
            const dir = directions[Math.floor(Math.random() * directions.length)];
            this.world.moveObject(gem, dir.dx, dir.dy);
        }
        
        gem.movementCooldown = gem.crawlsOn;
        if (gem.helpCooldown > 0) gem.helpCooldown--;
    }
    
    callForHelp(gem, target) {
        let helpCalled = false;
        
        for (const character of this.world.characters) {
            if (character.alive && character.infected) {
                const dist = this.distance(gem.x, gem.y, character.x, character.y);
                if (dist < 10) {
                    character.target = target;
                    character.behavior = 'hunt_dark_skinned';
                    helpCalled = true;
                    
                    this.world.history.push({
                        day: this.world.currentDay,
                        event: `Une Gemme a appelé ${character.name} pour aider à infecter ${target.name}!`,
                        type: 'infection'
                    });
                }
            }
        }
        
        return helpCalled;
    }
    
    greyKnightBehavior(knight) {
        if (knight.movementCooldown > 0) {
            knight.movementCooldown--;
            return;
        }
        
        if (this.world.currentDay - knight.lastDecisionChange > 10) {
            knight.decision = this.makeGreyKnightDecision(knight);
            knight.lastDecisionChange = this.world.currentDay;
        }
        
        if (knight.decision === 'hunt_infected' || knight.decision === 'hunt_gems') {
            this.greyKnightHuntBehavior(knight);
        } else if (knight.decision === 'help_humans') {
            this.greyKnightHelpHumans(knight);
        } else if (knight.decision === 'attack_humans') {
            this.greyKnightAttackHumans(knight);
        } else if (knight.decision === 'attack_neantien') {
            this.greyKnightAttackNeantien(knight);
        } else if (knight.decision === 'attack_base') {
            this.greyKnightAttackRandomBase(knight);
        } else if (knight.decision === 'defend_base') {
            this.greyKnightDefendBase(knight);
        } else {
            this.greyKnightWander(knight);
        }
        
        knight.movementCooldown = 1;
    }
    
    makeGreyKnightDecision(knight) {
        const decisions = ['hunt_infected', 'hunt_gems', 'help_humans', 'attack_humans', 'wander', 'attack_base', 'defend_base'];
        const weights = [0.3, 0.2, 0.15, 0.1, 0.1, 0.075, 0.075];
        
        if (knight.neantienGrudge) {
            decisions.push('attack_neantien');
            weights.push(0.1);
        }
        
        const humanBases = this.world.getBaseForFaction('human');
        const infectedBases = this.world.getBaseForFaction('infected');
        
        if (humanBases.length === 0) {
            weights[2] = 0.3;
        }
        
        const infectedCount = this.world.characters.filter(c => c.alive && c.infected).length;
        if (infectedCount > 10) {
            weights[0] = 0.4;
        }
        
        if (knight.diplomacyStatus.mariaDiplomacyActive) {
            weights[0] = 0;
            weights[2] = 0.3;
        }
        
        if (knight.diplomacyStatus.karlDiplomacyActive) {
            if (!decisions.includes('hunt_dark_tanned')) {
                decisions.push('hunt_dark_tanned');
                weights.push(0.3);
            }
        }
        
        let rand = Math.random();
        let sum = 0;
        for (let i = 0; i < decisions.length; i++) {
            sum += weights[i];
            if (rand <= sum) return decisions[i];
        }
        
        return 'wander';
    }
    
    greyKnightHuntBehavior(knight) {
        let target = null;
        let minDist = Infinity;
        
        if (knight.decision === 'hunt_infected') {
            for (const character of this.world.characters) {
                if (character.alive && character.infected) {
                    const dist = this.distance(knight.x, knight.y, character.x, character.y);
                    if (dist < minDist) {
                        minDist = dist;
                        target = character;
                    }
                }
            }
        } else if (knight.decision === 'hunt_gems') {
            for (const gem of this.world.objects) {
                if (gem.type === 'gem') {
                    const dist = this.distance(knight.x, knight.y, gem.x, gem.y);
                    if (dist < minDist) {
                        minDist = dist;
                        target = gem;
                    }
                }
            }
        }
        
        if (target) {
            if (minDist <= 1) {
                this.greyKnightAttack(knight, target);
            } else {
                this.moveTowardsObject(knight, target.x, target.y);
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightAttack(knight, target) {
        if (target.type === 'gem') {
            this.world.objects = this.world.objects.filter(g => g !== target);
            knight.gemsDestroyed = (knight.gemsDestroyed || 0) + 1;
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `Le Chevalier Gris a détruit une Gemme!`,
                type: 'grey_knight'
            });
        } else {
            const damage = 50;
            target.hp -= damage;
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `Le Chevalier Gris a attaqué ${target.name} et infligé ${damage} dégâts!`,
                type: 'grey_knight'
            });
            
            if (target.hp <= 0) {
                target.alive = false;
                knight.kills = (knight.kills || 0) + 1;
                
                this.world.history.push({
                    day: this.world.currentDay,
                    event: `Le Chevalier Gris a tué ${target.name}!`,
                    type: 'death'
                });
            }
        }
    }
    
    greyKnightHelpHumans(knight) {
        let baseToHelp = null;
        for (const base of this.world.buildings) {
            if (base.faction === 'human' && base.hp < 50) {
                baseToHelp = base;
                break;
            }
        }
        
        if (baseToHelp) {
            if (this.distance(knight.x, knight.y, baseToHelp.x, baseToHelp.y) > 1) {
                this.moveTowardsObject(knight, baseToHelp.x, baseToHelp.y);
            } else {
                this.greyKnightHuntBehavior(knight);
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightAttackHumans(knight) {
        let target = null;
        let minDist = Infinity;
        
        for (const character of this.world.characters) {
            if (character.alive && !character.infected) {
                const dist = this.distance(knight.x, knight.y, character.x, character.y);
                if (dist < minDist) {
                    minDist = dist;
                    target = character;
                }
            }
        }
        
        if (target) {
            if (minDist <= 1) {
                this.greyKnightAttack(knight, target);
            } else {
                this.moveTowardsObject(knight, target.x, target.y);
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightAttackNeantien(knight) {
        let target = null;
        let minDist = Infinity;
        
        for (const character of this.world.characters) {
            if (character.alive && character.race === 'neantien') {
                const dist = this.distance(knight.x, knight.y, character.x, character.y);
                if (dist < minDist) {
                    minDist = dist;
                    target = character;
                }
            }
        }
        
        if (target) {
            if (minDist <= 1) {
                this.greyKnightAttack(knight, target);
            } else {
                this.moveTowardsObject(knight, target.x, target.y);
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightAttackRandomBase(knight) {
        let targetBase = null;
        
        if (this.world.buildings.length > 0) {
            targetBase = this.world.buildings[Math.floor(Math.random() * this.world.buildings.length)];
        }
        
        if (targetBase) {
            if (this.distance(knight.x, knight.y, targetBase.x, targetBase.y) <= 1) {
                const damage = 20;
                const destroyed = this.world.damageBuilding(targetBase.x, targetBase.y, damage);
                
                if (destroyed) {
                    this.world.history.push({
                        day: this.world.currentDay,
                        event: `Le Chevalier Gris a détruit une base ${targetBase.faction}!`,
                        type: 'grey_knight'
                    });
                }
            } else {
                this.moveTowardsObject(knight, targetBase.x, targetBase.y);
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightDefendBase(knight) {
        let baseToDefend = null;
        
        if (this.world.buildings.length > 0) {
            baseToDefend = this.world.buildings[Math.floor(Math.random() * this.world.buildings.length)];
        }
        
        if (baseToDefend) {
            let nearestEnemy = null;
            let minDist = Infinity;
            
            for (const character of this.world.characters) {
                if (character.alive && character.faction !== baseToDefend.faction) {
                    const dist = this.distance(character.x, character.y, baseToDefend.x, baseToDefend.y);
                    if (dist < minDist && dist < 10) {
                        minDist = dist;
                        nearestEnemy = character;
                    }
                }
            }
            
            if (nearestEnemy) {
                if (this.distance(knight.x, knight.y, nearestEnemy.x, nearestEnemy.y) <= 1) {
                    this.greyKnightAttack(knight, nearestEnemy);
                } else {
                    this.moveTowardsObject(knight, nearestEnemy.x, nearestEnemy.y);
                }
            } else {
                if (this.distance(knight.x, knight.y, baseToDefend.x, baseToDefend.y) > 5) {
                    this.moveTowardsObject(knight, baseToDefend.x, baseToDefend.y);
                } else {
                    this.greyKnightWander(knight);
                }
            }
        } else {
            this.greyKnightWander(knight);
        }
    }
    
    greyKnightWander(knight) {
        const directions = [
            {dx: 2, dy: 0}, {dx: -2, dy: 0},
            {dx: 0, dy: 2}, {dx: 0, dy: -2}
        ];
        const dir = directions[Math.floor(Math.random() * directions.length)];
        this.world.moveObject(knight, dir.dx, dir.dy);
    }
    
    moveTowards(entity, targetX, targetY) {
        const dx = targetX - entity.x;
        const dy = targetY - entity.y;
        
        let moveX = 0, moveY = 0;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            moveX = dx > 0 ? 1 : -1;
        } else {
            moveY = dy > 0 ? 1 : -1;
        }
        
        if (entity.type) {
            this.world.moveObject(entity, moveX, moveY);
        } else {
            this.world.moveCharacter(entity, moveX, moveY);
        }
    }
    
    moveTowardsObject(obj, targetX, targetY) {
        const dx = targetX - obj.x;
        const dy = targetY - obj.y;
        
        let moveX = 0, moveY = 0;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            moveX = dx > 0 ? 1 : -1;
        } else {
            moveY = dy > 0 ? 1 : -1;
        }
        
        return this.world.moveObject(obj, moveX, moveY);
    }
    
    moveAwayFrom(entity, threatX, threatY) {
        const dx = entity.x - threatX;
        const dy = entity.y - threatY;
        
        let moveX = 0, moveY = 0;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            moveX = dx > 0 ? 1 : -1;
        } else {
            moveY = dy > 0 ? 1 : -1;
        }
        
        if (entity.type === 'gem' || entity.type === 'grey_knight') {
            this.world.moveObject(entity, moveX, moveY);
        } else {
            this.world.moveCharacter(entity, moveX, moveY);
        }
    }
    
    handleInteractions() {
        for (let i = 0; i < this.world.characters.length; i++) {
            const char1 = this.world.characters[i];
            if (!char1.alive) continue;
            
            for (let j = i + 1; j < this.world.characters.length; j++) {
                const char2 = this.world.characters[j];
                if (!char2.alive) continue;
                
                if (char1.x === char2.x && char1.y === char2.y) {
                    this.handleCharacterInteraction(char1, char2);
                }
            }
        }
        
        for (const character of this.world.characters) {
            if (!character.alive) continue;
            
            for (const object of this.world.objects) {
                if (character.x === object.x && character.y === object.y) {
                    this.handleCharacterObjectInteraction(character, object);
                }
            }
        }
    }
    
    handleCharacterInteraction(char1, char2) {
        if ((char1.specialTraits && char1.specialTraits.isMariaLineage && char2.infected) ||
            (char2.specialTraits && char2.specialTraits.isMariaLineage && char1.infected)) {
            
            const mariaChar = char1.specialTraits && char1.specialTraits.isMariaLineage ? char1 : char2;
            const infectedChar = char1.infected ? char1 : char2;
            
            const baseDamage = 20;
            const defense = infectedChar.tan * 2;
            const damage = Math.max(5, baseDamage - defense);
            
            infectedChar.hp -= damage;
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `${mariaChar.name} (lignée Maria) attaque violemment ${infectedChar.name} et inflige ${damage} dégâts!`,
                type: 'combat'
            });
            
            if (infectedChar.hp <= 0) {
                infectedChar.alive = false;
                mariaChar.kills = (mariaChar.kills || 0) + 1;
                
                this.world.history.push({
                    day: this.world.currentDay,
                    event: `${mariaChar.name} a tué ${infectedChar.name}! La lignée Maria est redoutable!`,
                    type: 'death'
                });
            }
            
            return;
        }
        
        if (char1.infected !== char2.infected) {
            const infected = char1.infected ? char1 : char2;
            const target = char1.infected ? char2 : char1;
            
            if (infected.infected && !target.infected) {
                this.attemptInfection(target, infected);
            }
        }
        
        if (char1.infected && char2.infected && 
            char1.behavior === 'hunt_dark_skinned' && 
            char2.behavior === 'hunt_dark_skinned') {
            
            if (!char1.group && !char2.group) {
                if (Math.random() < 0.3) {
                    char1.target = char2.target || this.findNearestTarget(char1, 'dark_or_tanned');
                    char2.target = char1.target;
                    
                    this.world.history.push({
                        day: this.world.currentDay,
                        event: `${char1.name} et ${char2.name} forment un groupe de chasse!`,
                        type: 'group'
                    });
                }
            }
        }
    }
    
    handleCharacterObjectInteraction(character, object) {
        if (object.type === 'gem' && !character.infected) {
            this.attemptInfection(character, object);
        }
    }
    
    handleReproduction() {
        for (const character of this.world.characters) {
            if (!character.alive || character.mate || this.world.currentDay - character.lastReproduction < 30) continue;
            
            const raceData = this.universe.getRace(character.race);
            const reproductionChance = raceData.reproductionRate;
            
            if (Math.random() < reproductionChance) {
                let mate = null;
                for (const other of this.world.characters) {
                    if (other.alive && other.id !== character.id && other.race === character.race &&
                        !other.mate && this.distance(character.x, character.y, other.x, other.y) <= 2) {
                        mate = other;
                        break;
                    }
                }
                
                if (mate) {
                    character.mate = mate.id;
                    mate.mate = character.id;
                    
                    const babyPos = this.world.findEmptyPosition();
                    if (babyPos) {
                        let babyName;
                        if (character.specialTraits && character.specialTraits.isMariaLineage && 
                            mate.specialTraits && mate.specialTraits.isMariaLineage) {
                            babyName = this.universe.generateChildName(character, mate);
                        } else if (character.specialTraits && character.specialTraits.isKarlLineage &&
                                  mate.specialTraits && mate.specialTraits.isKarlLineage) {
                            babyName = this.universe.generateChildName(character, mate);
                        } else {
                            babyName = `Enfant de ${character.name}`;
                        }
                        
                        const baby = {
                            id: this.world.characters.length + 1,
                            name: babyName,
                            race: character.race,
                            skin: Math.random() > 0.5 ? character.skin : mate.skin,
                            x: babyPos.x,
                            y: babyPos.y,
                            hp: 100,
                            maxHp: 100,
                            tan: 0,
                            maxTan: 10,
                            infectionResistance: Math.random() > 0.5 ? character.infectionResistance : mate.infectionResistance,
                            infected: character.infected,
                            infectionLevel: character.infected ? 100 : 0,
                            alive: true,
                            behavior: 'wander',
                            daysAlive: 0,
                            kills: 0,
                            infectionsCaused: 0,
                            children: 0,
                            mate: null,
                            lastReproduction: 0,
                            faction: character.faction,
                            memory: [],
                            specialTraits: {
                                isMariaLineage: character.specialTraits && character.specialTraits.isMariaLineage,
                                isKarlLineage: character.specialTraits && character.specialTraits.isKarlLineage,
                                aggressionLevel: character.specialTraits && character.specialTraits.isMariaLineage ? 
                                               character.specialTraits.aggressionLevel * 0.9 : 0.2,
                                diplomacySkill: character.specialTraits && character.specialTraits.isMariaLineage ?
                                              character.specialTraits.diplomacySkill * 0.9 : 0.3,
                                greyKnightRelation: 'neutral',
                                greyKnightCommunicationAttempts: 0
                            }
                        };
                        
                        this.world.characters.push(baby);
                        character.children = (character.children || 0) + 1;
                        mate.children = (mate.children || 0) + 1;
                        
                        this.world.history.push({
                            day: this.world.currentDay,
                            event: `${character.name} et ${mate.name} ont eu un enfant nommé ${babyName}!`,
                            type: 'reproduction'
                        });
                    }
                    
                    character.lastReproduction = this.world.currentDay;
                    mate.lastReproduction = this.world.currentDay;
                }
            }
        }
        
        for (const character of this.world.characters) {
            if (character.mate && this.world.currentDay - character.lastReproduction > 10) {
                character.mate = null;
            }
        }
    }
    
    handleGroupsAndBases() {
        for (const base of this.world.buildings) {
            base.hp = Math.min(100, base.hp + 0.1);
            
            for (const character of this.world.characters) {
                if (character.alive && character.faction === base.faction && 
                    !character.group && this.distance(character.x, character.y, base.x, base.y) < 15) {
                    character.group = base;
                    if (!base.members.includes(character.id)) {
                        base.members.push(character.id);
                    }
                }
            }
        }
        
        for (const character of this.world.characters) {
            if (character.alive && character.group) {
                const base = character.group;
                
                if (base.hp < 80) {
                    character.behavior = 'defend_base';
                    character.target = {x: base.x, y: base.y};
                }
                
                const enemyBases = this.world.buildings.filter(b => b.faction !== character.faction);
                if (enemyBases.length > 0 && Math.random() < 0.1) {
                    const targetBase = enemyBases[Math.floor(Math.random() * enemyBases.length)];
                    character.behavior = 'attack_base';
                    character.target = targetBase;
                }
            }
        }
    }
    
    buildBaseBehavior(character) {
        if (character.type === 'grey_knight') {
            character.behavior = 'wander';
            return;
        }
        
        if (!character.group) {
            if (this.world.isWalkable(character.x, character.y) && !this.world.getBuildingAt(character.x, character.y)) {
                const faction = character.faction || 'human';
                const base = this.world.createBuilding(character.x, character.y, `${faction}_base`, faction);
                character.group = base;
                base.members.push(character.id);
                
                this.world.history.push({
                    day: this.world.currentDay,
                    event: `${character.name} a construit une base ${faction}!`,
                    type: 'building'
                });
                
                character.behavior = 'defend_base';
            }
        } else {
            this.defendBaseBehavior(character);
        }
    }
    
    attackBaseBehavior(character) {
        if (character.target && character.target.type) {
            const base = character.target;
            
            if (this.distance(character.x, character.y, base.x, base.y) <= 1) {
                const damage = 5;
                const destroyed = this.world.damageBuilding(base.x, base.y, damage);
                
                if (destroyed) {
                    this.world.history.push({
                        day: this.world.currentDay,
                        event: `${character.name} a détruit une base ${base.faction}!`,
                        type: 'combat'
                    });
                    character.target = null;
                    character.behavior = character.infected ? 'hunt_dark_skinned' : 'wander';
                }
            } else {
                this.moveTowards(character, base.x, base.y);
            }
        } else {
            character.behavior = character.infected ? 'hunt_dark_skinned' : 'wander';
        }
    }
    
    defendBaseBehavior(character) {
        if (character.group) {
            const base = character.group;
            
            let nearestEnemy = null;
            let minDist = Infinity;
            
            for (const other of this.world.characters) {
                if (other.alive && other.faction !== character.faction) {
                    const dist = this.distance(character.x, character.y, other.x, other.y);
                    if (dist < minDist && dist < 10) {
                        minDist = dist;
                        nearestEnemy = other;
                    }
                }
            }
            
            if (nearestEnemy && minDist <= 1) {
                this.attackTarget(character, nearestEnemy);
            } else if (nearestEnemy) {
                this.moveTowards(character, nearestEnemy.x, nearestEnemy.y);
            } else {
                if (this.distance(character.x, character.y, base.x, base.y) > 5) {
                    this.moveTowards(character, base.x, base.y);
                } else {
                    this.wanderBehavior(character);
                }
            }
        }
    }
    
    groupBehavior(character) {
        if (character.group) {
            const base = character.group;
            const groupMembers = this.world.characters.filter(c => 
                c.alive && c.group === base && c.id !== character.id
            );
            
            if (groupMembers.length > 0) {
                const centerX = Math.round(groupMembers.reduce((sum, c) => sum + c.x, 0) / groupMembers.length);
                const centerY = Math.round(groupMembers.reduce((sum, c) => sum + c.y, 0) / groupMembers.length);
                
                if (this.distance(character.x, character.y, centerX, centerY) > 3) {
                    this.moveTowards(character, centerX, centerY);
                } else {
                    this.wanderBehavior(character);
                }
            } else {
                this.wanderBehavior(character);
            }
        } else {
            this.wanderBehavior(character);
        }
    }
    
    wanderBehavior(character) {
        const raceData = this.universe.getRace(character.race);
        const moves = raceData.movement;
        
        for (let i = 0; i < moves; i++) {
            const directions = [
                {dx: 1, dy: 0}, {dx: -1, dy: 0},
                {dx: 0, dy: 1}, {dx: 0, dy: -1}
            ];
            
            const dir = directions[Math.floor(Math.random() * directions.length)];
            this.world.moveCharacter(character, dir.dx, dir.dy);
        }
    }
    
    communicateWithGreyKnightBehavior(character) {
        const greyKnight = this.world.getGreyKnight();
        if (!greyKnight) {
            character.behavior = 'wander';
            return;
        }
        
        const distance = this.distance(character.x, character.y, greyKnight.x, greyKnight.y);
        
        if (distance <= 2) {
            this.attemptCommunicationWithGreyKnight(character, greyKnight);
            character.behavior = 'wander';
        } else {
            this.moveTowards(character, greyKnight.x, greyKnight.y);
        }
    }
    
    attemptCommunicationWithGreyKnight(character, greyKnight) {
        const isMariaLineage = character.specialTraits && character.specialTraits.isMariaLineage;
        const isKarlLineage = character.specialTraits && character.specialTraits.isKarlLineage;
        
        character.specialTraits.greyKnightCommunicationAttempts = 
            (character.specialTraits.greyKnightCommunicationAttempts || 0) + 1;
        
        let successChance = 0.3;
        let outcome = '';
        
        if (isMariaLineage) {
            successChance = 0.6 + (character.specialTraits.diplomacySkill || 0.3);
            
            if (character.name.includes("l'enfant de l'enfant de Maria")) {
                const fightChance = 0.4;
                if (Math.random() < fightChance) {
                    const damage = 50;
                    greyKnight.hp -= damage;
                    outcome = `${character.name} attaque le Chevalier Gris et inflige ${damage} dégâts!`;
                    
                    if (greyKnight.hp <= 0) {
                        this.world.objects = this.world.objects.filter(obj => obj !== greyKnight);
                        outcome = `${character.name} a vaincu le Chevalier Gris!`;
                    } else {
                        const counterDamage = 100;
                        character.hp -= counterDamage;
                        if (character.hp <= 0) {
                            character.alive = false;
                            outcome = `Le Chevalier Gris riposte et tue ${character.name}!`;
                        }
                    }
                } else {
                    if (Math.random() < successChance) {
                        greyKnight.diplomacyStatus.mariaDiplomacyActive = true;
                        greyKnight.diplomacyStatus.lastDiplomacyChange = this.world.currentDay;
                        outcome = `${character.name} convainc le Chevalier Gris de cesser d'attaquer les infectés!`;
                    } else {
                        outcome = `Le Chevalier Gris ignore ${character.name}.`;
                    }
                }
            } else {
                if (Math.random() < successChance) {
                    greyKnight.mariaLineageRelations[character.id] = 'friendly';
                    outcome = `${character.name} établit une relation amicale avec le Chevalier Gris.`;
                } else {
                    greyKnight.mariaLineageRelations[character.id] = 'hostile';
                    outcome = `Le Chevalier Gris rejette ${character.name}.`;
                }
            }
        } else if (isKarlLineage) {
            successChance = 0.4;
            
            if (Math.random() < successChance) {
                greyKnight.diplomacyStatus.karlDiplomacyActive = true;
                greyKnight.diplomacyStatus.lastDiplomacyChange = this.world.currentDay;
                outcome = `${character.name} convainc le Chevalier Gris de tuer les personnes à peau foncée et bronzées!`;
            } else {
                outcome = `Le Chevalier Gris refuse la demande de ${character.name}.`;
            }
        } else {
            successChance = 0.1;
            
            if (Math.random() < successChance) {
                outcome = `${character.name} parvient à communiquer avec le Chevalier Gris.`;
            } else {
                outcome = `Le Chevalier Gris ignore ${character.name}.`;
            }
        }
        
        this.world.history.push({
            day: this.world.currentDay,
            event: outcome,
            type: 'diplomacy'
        });
    }
    
    attemptInfection(character, source = null) {
        let infectionChance = 0.3;
        
        if (character.skin === 'fonce') infectionChance *= 0.5;
        if (character.tan >= 5) infectionChance *= (1 - character.tan * 0.1);
        if (source && source.type === 'gem') infectionChance *= 1.5;
        
        if (Math.random() < infectionChance) {
            character.infected = true;
            character.infectionLevel = 100;
            character.race = Math.random() > 0.5 ? 'gemmien' : 'neantien';
            character.behavior = 'hunt_dark_skinned';
            character.faction = 'infected';
            
            this.world.history.push({
                day: this.world.currentDay,
                event: `${character.name} a été infecté et devient ${character.race}.`,
                type: 'infection'
            });
            
            if (source) {
                source.infectionsCaused = (source.infectionsCaused || 0) + 1;
            }
        } else {
            this.world.history.push({
                day: this.world.currentDay,
                event: `${character.name} a résisté à l'infection grâce à ${character.tan >= 5 ? 'son bronzage' : 'sa peau foncée'}.`,
                type: 'resistance'
            });
        }
    }
    
    distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    }
    
    cleanupDead() {
        const deadCount = this.world.characters.filter(c => !c.alive).length;
        this.world.characters = this.world.characters.filter(char => char.alive);
        
        for (const base of this.world.buildings) {
            base.members = base.members.filter(memberId => 
                this.world.characters.some(c => c.id === memberId)
            );
        }
        
        if (deadCount > 0) {
            this.world.history.push({
                day: this.world.currentDay,
                event: `${deadCount} personnage(s) ont été retirés du monde.`,
                type: 'cleanup'
            });
        }
    }
}