class NameGenerator {
    constructor() {
        this.names = {
            humain: this.generateNames(500, ['Jean', 'Marie', 'Pierre', 'Sophie']),
            gemmien: this.generateNames(500, ['Aur', 'Sol', 'Lum']),
            neantien: this.generateNames(500, ['Umbr', 'Noct', 'Dark']),
            elvarlinne: this.generateNames(500, ['Ael', 'Lir', 'Gal']),
            gorbien: this.generateNames(500, ['Grik', 'Mog', 'Thrag']),
            torque: this.generateNames(500, ['Grom', 'Krush', 'Bash'])
        };
    }

    generateNames(count, baseNames) {
        const names = [...baseNames];
        while (names.length < count) {
            const base = baseNames[Math.floor(Math.random() * baseNames.length)];
            const suffix = Math.random() > 0.5 ? Math.floor(Math.random() * 1000) : '';
            const name = base + suffix;
            if (!names.includes(name)) names.push(name);
        }
        return names;
    }

    getRandomName(race) {
        const list = this.names[race] || this.names.humain;
        return list[Math.floor(Math.random() * list.length)];
    }

    generateChildName(parentName, race, generation) {
        if (parentName.includes("Maria")) {
            if (generation === 1) return "Enfant de Maria";
            if (generation === 2) return "Enfant de l'Enfant de Maria";
            return `Descendant de Maria (${generation})`;
        }
        return this.getRandomName(race);
    }
}