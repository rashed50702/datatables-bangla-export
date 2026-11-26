window.DonationData = (() => {
    const FUNDS = ['যাকাত', 'সাদাকাহ', 'ফিতরা', 'Waqf', 'General Fund', 'জরুরি ত্রাণ'];
    const METHODS = ['Cash', 'বিকাশ', 'নগদ', 'Bank Transfer', 'চেক', 'Card'];
    const STATUSES = ['Received', 'Pending', 'Refunded'];
    const DISTRICTS = [['Dhaka', 'ঢাকা'], ['Chattogram', 'চট্টগ্রাম'], ['Sylhet', 'সিলেট'], ['Rajshahi', 'রাজশাহী'], ['Khulna', 'খুলনা'], ['Barishal', 'বরিশাল'], ['Rangpur', 'রংপুর'], ['Mymensingh', 'ময়মনসিংহ'], ['Cumilla', 'কুমিল্লা'], ['Gazipur', 'গাজীপুর'], ['Narayanganj', 'নারায়ণগঞ্জ'], ['Bogura', 'বগুড়া'], ['Cox\'s Bazar', 'কক্সবাজার'], ['Jashore', 'যশোর'], ['Noakhali', 'নোয়াখালী'], ['Tangail', 'টাঙ্গাইল'], ['Kushtia', 'কুষ্টিয়া'], ['Pabna', 'পাবনা']];
    const NAMES = {
        en: [['Rashedul', 'Abdul', 'Kamrul', 'Shahidul', 'Mizanur', 'Habibur', 'Nazmul', 'Tanvir', 'Arif', 'Imran', 'Nusrat', 'Farzana', 'Sharmin', 'Tasnim', 'Ayesha', 'Fatema', 'Rokeya', 'Sadia'], ['Hasan', 'Rahman', 'Islam', 'Hossain', 'Ahmed', 'Karim', 'Uddin', 'Chowdhury', 'Sarker', 'Akter', 'Begum', 'Khatun', 'Siddique', 'Talukder']],
        bn: [['মোঃ রাশেদুল', 'আব্দুল', 'কামরুল', 'শহিদুল', 'মিজানুর', 'হাবিবুর', 'নাজমুল', 'তানভীর', 'আরিফ', 'ইমরান', 'নুসরাত', 'ফারজানা', 'শারমিন', 'তাসনিম', 'আয়েশা', 'ফাতেমা', 'রোকেয়া', 'সাদিয়া'], ['হাসান', 'রহমান', 'ইসলাম', 'হোসেন', 'আহমেদ', 'করিম', 'উদ্দিন', 'চৌধুরী', 'সরকার', 'আক্তার', 'বেগম', 'খাতুন', 'সিদ্দিকী', 'তালুকদার']]
    };
    const REMARKS = [
        'মাসিক যাকাত প্রদান', 'Monthly sponsorship for orphan student', 'এতিম শিক্ষার্থীর জন্য Scholarship', 'Flood relief - বন্যার্তদের সহায়তা',
        'রমজান উপলক্ষে খাদ্য সহায়তা', 'Medical support for kidney patient', 'ক্ষুদ্র ব্যবসার জন্য Qard-e-Hasanah', 'Winter clothes / শীতবস্ত্র বিতরণ',
        'মসজিদ ও মাদ্রাসা উন্নয়ন', 'Skill development training', 'বিধবা ভাতা - Widow support', 'Eid gift for underprivileged children',
        'নলকূপ স্থাপন (Tube-well)', 'স্বাস্থ্যসেবা ক্যাম্প', 'Zakat on business assets', 'শিক্ষা উপকরণ বিতরণ'
    ];
    const PREFIX = ['013', '014', '015', '016', '017', '018', '019'];
    const AMOUNTS = [[500, 18], [1000, 20], [2000, 15], [5000, 14], [10000, 12], [25000, 9], [50000, 6], [100000, 4], [250000, 2]];
    const AMOUNT_WEIGHT = AMOUNTS.reduce((s, [, w]) => s + w, 0);

    const rng = (seed) => () => {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };

    const generate = (count, seed = 20261126) => {
        const r = rng(seed);
        const pick = (arr) => arr[Math.floor(r() * arr.length)];
        const start = Date.UTC(2025, 0, 1);
        const span = Math.max(1, Math.floor((Date.now() - start) / 86400000));
        const pad = (n, l = 2) => String(n).padStart(l, '0');
        const rows = new Array(count);

        for (let i = 0; i < count; i++) {
            const lang = r() < 0.5 ? 'bn' : 'en';
            const [first, last] = NAMES[lang];
            const district = pick(DISTRICTS);
            const d = new Date(start + Math.floor(r() * span) * 86400000);
            let w = r() * AMOUNT_WEIGHT, base = AMOUNTS[0][0];
            for (const [a, wt] of AMOUNTS) { if ((w -= wt) <= 0) { base = a; break; } }
            const amount = Math.round(base * (0.5 + r()) / 10) * 10 + (r() < 0.15 ? Math.round(r() * 99) / 100 : 0);
            const s = r();

            rows[i] = {
                id: i + 1,
                receipt: `RCPT-${d.getUTCFullYear()}-${pad(i + 1, 5)}`,
                donor: `${pick(first)} ${pick(last)}`,
                mobile: `${pick(PREFIX)}${pad(Math.floor(r() * 1e8), 8)}`,
                districtKey: district[0],
                district: district[lang === 'bn' ? 1 : 0],
                fund: pick(FUNDS),
                method: pick(METHODS),
                date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
                status: s < 0.86 ? STATUSES[0] : s < 0.97 ? STATUSES[1] : STATUSES[2],
                remarks: pick(REMARKS),
                amount: Number(amount.toFixed(2))
            };
        }
        return rows;
    };

    return { FUNDS, METHODS, STATUSES, DISTRICTS, generate };
})();
