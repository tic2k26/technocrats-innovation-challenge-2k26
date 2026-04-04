import mongoose from "mongoose";

const { Schema } = mongoose;

const employeeSchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },

    username: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    token: {
        type: String
    },

    pincode: {   // ✅ Added field
        type: String,
        required: true
    }
});

const Employees = mongoose.model("Employees", employeeSchema);

export { Employees };