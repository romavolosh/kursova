const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    location: {
        building: String,
        floor: String,
        room: String
    },
    budget: {
        type: Number,
        min: 0,
        default: 0
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

departmentSchema.index({ name: 1 }, { unique: true });

departmentSchema.virtual('employeeCount', {
    ref: 'Employee',
    localField: '_id',
    foreignField: 'department',
    count: true
});

departmentSchema.pre('save', async function(next) {
    if (this.manager) {
        const Employee = mongoose.model('Employee');
        const managerExists = await Employee.exists({ _id: this.manager });
        if (!managerExists) {
            throw new Error('Вказаний керівник не існує');
        }
    }
    next();
});

module.exports = mongoose.model('Department', departmentSchema);