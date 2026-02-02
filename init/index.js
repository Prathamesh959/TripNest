const mongoose = require("mongoose");
const initData = require("./data");
const Listing = require("../models/listing");
async function main() {
    await mongoose.connect('mongodb://127.0.0.1:27017/tripnest');
}

main().then(() => {
    console.log("connected to DB");
}).catch((err) => {
    console.log(err);
})

const initDB = async () => {
    await Listing.deleteMany({});
    initData.data = initData.data.map((obj) => ({ ...obj, owner: "697d9a2d90b851b04c28036d" }));
    await Listing.insertMany(initData.data);
    console.log("data was initialized");
}

initDB();