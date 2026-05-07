const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: String,
    startDate: {
        type: Date,
        required: true
    },
    endDate: Date,
    status: {
        type: String,
        enum: ['active', 'completed', 'on-hold', 'cancelled'],
        default: 'active'
    },
    budget: {
        type: Number,
        min: 0
    }
});

const employeeSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    phoneNumber: {
        type: String,
        required: true,
        trim: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    dateOfHire: {
        type: Date,
        required: true
    },
    position: {
        type: String,
        required: true,
        trim: true
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: true
    },
    salary: {
        type: Number,
        required: true,
        min: 0
    },
    salaryAccount: {
        type: String,
        required: true,
        trim: true
    },
    workExperience: {
        type: Number,
        required: true,
        min: 0
    },
    workHours: {
        type: Number,
        required: true,
        min: 0,
        default: 40  
    },
    address: {
        street: String,
        city: String,
        state: String,
        zipCode: String
    },
    projects: [projectSchema]
}, {
    timestamps: true
});

employeeSchema.statics.findTopAttractivePositions = async function() {
    return this.aggregate([
        {
            $group: {
                _id: "$position",
                avgSalary: { $avg: "$salary" },
                avgHours: { $avg: "$workHours" },
                count: { $sum: 1 }
            }
        },
        {
            $project: {
                position: "$_id",
                attractivenessRatio: { $divide: ["$avgSalary", "$avgHours"] },
                avgSalary: 1,
                avgHours: 1,
                count: 1
            }
        },
        { $sort: { attractivenessRatio: -1 } },
        { $limit: 5 }
    ]);
};

employeeSchema.statics.findMostProfitableInPosition = async function(position) {
    return this.aggregate([
        { $match: { position: position } },
        {
            $project: {
                fullName: { $concat: ["$lastName", " ", "$firstName"] },
                workExperience: 1,
                totalProjectValue: {
                    $reduce: {
                        input: "$projects",
                        initialValue: 0,
                        in: { $add: ["$$value", "$$this.budget"] }
                    }
                }
            }
        },
        {
            $project: {
                fullName: 1,
                profitabilityRatio: {
                    $divide: ["$totalProjectValue", { $max: ["$workExperience", 1] }]
                },
                workExperience: 1,
                totalProjectValue: 1
            }
        },
        { $sort: { profitabilityRatio: -1 } },
        { $limit: 1 }
    ]);
};

function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

employeeSchema.statics.searchEmployees = async function(keyword) {
    if (!keyword) return [];
    
    const safeKeyword = escapeRegex(keyword.trim());
    return this.find({
        $or: [
            { firstName: { $regex: safeKeyword, $options: 'i' } },
            { lastName: { $regex: safeKeyword, $options: 'i' } },
            { position: { $regex: safeKeyword, $options: 'i' } },
            { email: { $regex: safeKeyword, $options: 'i' } },
            { phoneNumber: { $regex: safeKeyword, $options: 'i' } },
            { salaryAccount: { $regex: safeKeyword, $options: 'i' } }
        ]
    })
    .populate('department', 'name')
    .sort({ lastName: 1, firstName: 1 });
};

employeeSchema.statics.searchProjects = async function(keyword) {
    if (!keyword) return [];
    
    const safeKeyword = escapeRegex(keyword.trim());
    const employees = await this.find({
        'projects': {
            $elemMatch: {
                $or: [
                    { name: { $regex: safeKeyword, $options: 'i' } },
                    { description: { $regex: safeKeyword, $options: 'i' } }
                ]
            }
        }
    }).populate('department', 'name');

    let results = [];
    employees.forEach(employee => {
        employee.projects.forEach(project => {
            if (project.name.match(new RegExp(safeKeyword, 'i')) || 
                (project.description && project.description.match(new RegExp(safeKeyword, 'i')))) {
                results.push({
                    projectId: project._id,
                    projectName: project.name,
                    projectDescription: project.description,
                    projectStatus: project.status,
                    projectStartDate: project.startDate,
                    projectEndDate: project.endDate,
                    employeeId: employee._id,
                    employeeName: `${employee.lastName} ${employee.firstName}`,
                    department: employee.department.name
                });
            }
        });
    });
    
    return results;
};

employeeSchema.statics.advancedSearch = async function(criteria) {
    const query = {};

    if (criteria.firstName?.trim()) {
        query.firstName = { $regex: escapeRegex(criteria.firstName.trim()), $options: 'i' };
    }
    if (criteria.lastName?.trim()) {
        query.lastName = { $regex: escapeRegex(criteria.lastName.trim()), $options: 'i' };
    }
    if (criteria.position?.trim()) {
        query.position = { $regex: escapeRegex(criteria.position.trim()), $options: 'i' };
    }
    if (criteria.department) {
        query.department = criteria.department;
    }
    if (criteria.salaryMin) {
        query.salary = { $gte: parseFloat(criteria.salaryMin) };
    }
    if (criteria.salaryMax) {
        if (!query.salary) query.salary = {};
        query.salary.$lte = parseFloat(criteria.salaryMax);
    }
    if (criteria.experienceMin) {
        query.workExperience = { $gte: parseInt(criteria.experienceMin) };
    }
    if (criteria.experienceMax) {
        if (!query.workExperience) query.workExperience = {};
        query.workExperience.$lte = parseInt(criteria.experienceMax);
    }
    if (criteria.dateOfHireStart) {
        query.dateOfHire = { $gte: new Date(criteria.dateOfHireStart) };
    }
    if (criteria.dateOfHireEnd) {
        if (!query.dateOfHire) query.dateOfHire = {};
        query.dateOfHire.$lte = new Date(criteria.dateOfHireEnd);
    }

    return this.find(query)
        .populate('department', 'name')
        .sort({ lastName: 1, firstName: 1 });
};

employeeSchema.statics.globalSearch = async function(keyword) {
    if (!keyword || typeof keyword !== 'string') {
        return { employees: [], projects: [], departments: [] };
    }

    const safeKeyword = escapeRegex(keyword.trim());
    
    try {
        const [employees, projectResults] = await Promise.all([
            this.searchEmployees(keyword),
            this.searchProjects(keyword)
        ]);

        const departments = await mongoose.model('Department').find({
            $or: [
                { name: { $regex: safeKeyword, $options: 'i' } },
                { description: { $regex: safeKeyword, $options: 'i' } }
            ]
        }).sort('name');

        return {
            employees: employees || [],
            projects: projectResults || [],
            departments: departments || []
        };
    } catch (error) {
        console.error('Error in globalSearch:', error);
        return { employees: [], projects: [], departments: [] };
    }
};

employeeSchema.virtual('fullName').get(function() {
    return `${this.lastName} ${this.firstName}`;
});

employeeSchema.index({ lastName: 1, firstName: 1 });
employeeSchema.index({ department: 1 });
employeeSchema.index({ position: 1 });

module.exports = mongoose.model('Employee', employeeSchema);