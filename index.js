const { MongoClient } = require("mongodb");
const Functions = require("./functions");

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function main() {
    try {
        await client.connect();
        console.log("Base connection complited\n");

        const db = client.db("rent");

        const session = client.startSession();
        try {
            session.startTransaction();

            // инициализация коллекций
            await db.createCollection("rooms", {
                validator: {
                    $jsonSchema: {
                        bsonType: "object",
                        required: ["room_no", "address", "square", "price"],
                        properties: {
                            room_no: {
                                bsonType: "int",
                                description: "Room id"
                            },
                            address: {
                                bsonType: "string",
                                description: "Room address"
                            },
                            square: {
                                bsonType: "int",
                                minimum: 1,
                                description: "Room square"
                            },
                            price: {
                                bsonType: "double",
                                minimum: 0,
                                description: "Room rent price"
                            }
                        }
                    }
                }
            });

            await db.createCollection("renters", {
                validator: {
                    $jsonSchema: {
                        bsonType: "object",
                        required: ["renter_no", "name", "address"],
                        properties: {
                            rentor_no: {
                                bsonType: "int",
                                description: "Renter id"
                            },
                            name: {
                                bsonType: "string",
                                description: "Renter name"
                            },
                            address: {
                                bsonType: "string",
                                description: "Renter address"
                            }
                        }
                    }
                }
            });

            await db.createCollection("agreements", {
                validator: {
                    $jsonSchema: {
                        bsonType: "object",
                        required: ["agreement_no", "date_start", "date_end", "room_no", "renter_no"],
                        properties: {
                            agreement_no: {
                                bsonType: "int",
                                description: "Agreement id"
                            },
                            date_start: {
                                bsonType: "date",
                                description: "Date of agreement starting"
                            },
                            data_end: {
                                bsonType: "date",
                                description: "Date of agreement ending"
                            },
                            room_no: {
                                bsonType: "int",
                                description: "Room reference"
                            },
                            renter_no: {
                                bsonType: "int",
                                description: "Renter reference"
                            }
                        }
                    }
                }
            });

            //заполнение коллекций
            const rooms = Functions.generateRooms(150);
            await db.collection("rooms").insertMany(rooms);
            console.log("Inserted " + rooms.length + " strokes in rooms");

            const renters = Functions.generateRenters(150);
            await db.collection("renters").insertMany(renters);
            console.log("Inserted " + renters.length + " strokes in renters");

            const agreements = Functions.generateAgreements(15000);
            await db.collection("agreements").insertMany(agreements);
            console.log("Inserted " + agreements.length + " strokes in agreements");

            await session.commitTransaction();
            console.log("Transaction completed");
        } catch(err) {
            console.error("Transaction error: ", err);
            console.log("Transaction error: ", err);
            await session.abortTransaction();

            await db.dropDatabase();
            console.log("\nBase deleted");
        } finally {
            await session.endSession();
        }
    } catch(err) {
        console.error("Connection error: ", err);
        console.log("Connection error: ", err);
    } finally {
        await client.close();
    }
}

main()