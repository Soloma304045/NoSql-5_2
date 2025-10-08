const { MongoClient } = require("mongodb");
const Functions = require("./functions");

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function main() {
    try {
        await client.connect();
        console.log("Base connection completed\n");

        const db = client.db("rent");

        const totalPrice = await Functions.totalPrice(db);

        const priceMap = new Map(totalPrice.map(tp => [tp.room_no, tp.amount]));
        const rooms = await db.collection("rooms")
            .find({ room_no: { $lt: 20 } })
            .sort({ room_no: 1 })
            .toArray();

        const result = rooms.map(r => ({
            room_no: r.room_no,
            square: r.square,
            amount: priceMap.get(r.room_no) || 0
        }));

        console.log(JSON.stringify(result, null, 2));
        console.log("Query completed");
        
    } catch (err) {
        console.error("Execution error:", err);
    } finally {
        await client.close();
    }
}

main();
