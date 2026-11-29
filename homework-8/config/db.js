import { Sequelize } from "sequelize";
import config from "./config.json" with { type: "json" };

const dbConfig = config.development;

const sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    {
        host: dbConfig.host,
        port: dbConfig.port,
        dialect: dbConfig.dialect
    }
);

export default sequelize;