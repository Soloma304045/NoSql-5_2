const { Int32, Double } = require("mongodb");

class Functions {
    static generateRooms(count) {
        const cities = [
            'Minsk', 'Grodno', 'Brest', 'Gomel', 
            'Mogilev', 'Vitebsk', 'Baranovichi', 'Bobruisk', 
            'Orsha', 'Pinsk'
        ];
        const streets = [
            'Lenin', 'Sovetskaya', 'Oktyabrskaya', 'Partizanskaya', 'Kosmonavtov',
            'Nezavisimosti', 'Pobeda', 'Truda', 'Gagarin', 'Yubileinaya',
            'Shkolnaya', 'Zelenaya', 'Sportivnaya', 'Molodezhnaya', 'Tsentralnaya'
        ];
        const rooms = [];

        for (let i = 1; i <= count; i++) {
            const room_no = i;
            const address = cities[i % 10] + ", st. " + streets[i % 15] + ", h. " + i % 10;
            const square = (20 + (i % 80));
            const price = (200 + (i % 800));

            rooms.push({
                room_no: new Int32 (room_no),
                address: address,
                square: new Int32 (square),
                price: new Double (price)
            });
        }

        return rooms;
    }

    static generateRenters(count) {
        const names = [
            'Yuri', 'Anton', 'Alexey', 'Andrey',
            'Nikolai', 'Stanislav', 'Yaroslav', 'Maxim',
            'Viktor', 'Nikita'
        ];
        const surnames = [
            'Shapovalovich', 'Kurmyako', 'Staromoytov',
            'Kirpichev', 'Sidelov', 'Tarkovich', 'Liteev',
            'Barinov', 'Shtolin', 'Lynchman'
        ];
        const patronymics = [
            'Andreevich', 'Maksimovich', 'Nikolaevich', 'Stanislavovich',
            'Yurievich', 'Viktorovich', 'Alekseevich', 'Artemovich',
            'Mikhailovich', 'Yaroslavovich'
        ];

        const cities = [
            'Minsk', 'Grodno', 'Brest', 'Gomel', 
            'Mogilev', 'Vitebsk', 'Baranovichi', 'Bobruisk', 
            'Orsha', 'Pinsk'
        ];
        const streets = [
            'Davydova', 'Fonovaya', 'Khatunina', 'Troitskaya',
            'Tsentralnaya', 'Volynskaya', 'Koltsevaya', 'Sentyabrskaya',
            'Zamorkina', 'Toropykina'
        ];
        const renters = [];

        for (let i = 1; i <= count; i++) {
            const renter_no = i + 1;
            const name = names[i % 10] + " " + surnames[i % 10] + " " + patronymics[i % 10];
            const address = cities[i % 10] + ", st. " + streets[i % 10] + ", h. " + i % 10;

            renters.push({
                renter_no: new Int32 (renter_no),
                name: name,
                address: address
            });
        }

        return renters;
    }

    static generateAgreements(count, rooms_count=100, renters_count=150) {
        const agreements = [];
        let date_start = new Date("2025-01-01");
        let date_end = new Date("2025-01-02");

        let agreement_no = 1;

        for (let room_no = 1; room_no <= rooms_count; room_no++) {
            for (let renter_no = 1; renter_no <= renters_count; renter_no++) {
            if (agreement_no > count) break;

            date_start = new Date(date_end.getTime() + (agreement_no % 7) * 24 * 60 * 60 * 1000);
            date_end = new Date(date_start.getTime() + ((agreement_no % 7) + (agreement_no % 30) + 1) * 24 * 60 * 60 * 1000);

            agreements.push({
                agreement_no: new Int32(agreement_no),
                date_start,
                date_end,
                room_no: new Int32(room_no),
                renter_no: new Int32(renter_no)
            });

            agreement_no++;
            }
        }

        return agreements;
    }


    static async totalPrice(db, id) {
        const result = await db.collection("renters").aggregate([
            {
                $match: {
                    renter_no: id
                }
            },
            {
                $project: {
                    _id: 0,
                    renter_no: 1,
                    name: 1,
                    address: 1
                }
            }
        ]).toArray();

        return result;
    }

    static async totalPrice(db) {
        const result = await db.collection("agreements").aggregate([
            {
                $lookup: {
                    from: "rooms",
                    localField: "room_no",
                    foreignField: "room_no",
                    as: "room_info"
                }
            },
            {
                $unwind: "$room_info"
            },
            {
                $match: {
                    date_end: {
                        $ne: null
                    }
                }
            },
            {
                $addFields: {
                    total_price: {
                        $multiply: [
                            {
                                $divide: [
                                    { $subtract: ["$date_end", "$date_start"] },
                                    1000 * 60 * 60 * 24
                                ]
                            },
                            "$room_info.price"
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: "$room_info.room_no",
                    address: { $first: "$room_info.address" },
                    amount: { $sum: "$total_price" }
                }
            },
            {
                $project: {
                    _id: 0,
                    room_no: "$_id",
                    address: 1,
                    amount: { $round: ["$amount", 2] }
                }
            }
        ]).toArray();

        return result;
    }

    static async free_rooms(db, date_s, date_e) {
        const date_start = new Date(date_s);
        const date_end = new Date(date_e);

        const result = await db.collection("rooms").aggregate([
            {
                $lookup: {
                    from: "agreements",
                    localField: "room_no",
                    foreignField: "room_no",
                    as: "agreements"
                }
            },   
            {
                $match: {
                    $expr: {
                        $not: {
                            $anyElementTrue: {
                                $map: {
                                    input: "$agreements",
                                    as: "ag",
                                    in: {
                                        $and: [
                                            { $lte: ["$$ag.date_start", date_end] },
                                            { $lte: [date_start, "$$ag.date_end"] }
                                        ]
                                    }
                                }
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    room_no: 1,
                    address: 1,
                    square: 1,
                    price: 1
                }
            }
        ]).toArray();

        return result;
    }
}

module.exports = Functions;