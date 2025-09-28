import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Portfolio from "./models/Portfolio.js";
import logger from "./utils/logger.js";

const seedPortfolios = async () => {
  try {
    await connectDB();

    const data = [
      {
        _id: new mongoose.Types.ObjectId("68a45b0f1ec49f52c1f0c81f"),
        name: "1",
        description: "Aggressive investments",
        __v: 50000,
      },
      {
        _id: new mongoose.Types.ObjectId("68a45b0f1ec49f52c1f0c820"),
        name: "2",
        description: "Stable and secure investments",
        __v: 55000,
      },
      {
        _id: new mongoose.Types.ObjectId("68a45b0f1ec49f52c1f0c821"),
        name: "3",
        description: "Investments in technology sector",
        __v: 35000,
      },
      {
        _id: new mongoose.Types.ObjectId("68a45b0f1ec49f52c1f0c822"),
        name: "4",
        description: "Dividend-paying stocks for income",
        __v: 15000,
      },
      {
        _id: new mongoose.Types.ObjectId("68bdd500587bf9cab729b671"),
        name: "5",
        description: "US Stocks & Crypto",
        __v: 15000,
      },
      {
        _id: new mongoose.Types.ObjectId("68bdd500587bf9cab729b672"),
        name: "6",
        description: "Balanced portfolio",
        __v: 25000,
      },
      {
        _id: new mongoose.Types.ObjectId("68bdd500587bf9cab729b673"),
        name: "7",
        description: "Long-term investments",
        __v: 40000,
      },
      {
        _id: new mongoose.Types.ObjectId("68bdd500587bf9cab729b674"),
        name: "8",
        description: "High-risk, high-reward",
        __v: 60000,
      },
    ];

    await Portfolio.deleteMany({});
    await Portfolio.insertMany(data);

    logger.info("✅ 8 Portfolios seeded successfully");
    process.exit(0);
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
};

seedPortfolios();
