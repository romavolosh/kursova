const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Department = require('../../models/department');
const Employee = require('../../models/employee');

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    
    const collection = mongoose.connection.collection('departments');
    await collection.createIndex({ name: 1 }, { unique: true });
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await Department.deleteMany({});
    await Employee.deleteMany({});
});

describe('Department Model Tests', () => {
    test('should create a department with valid data', async () => {
        const departmentData = {
            name: 'IT Department',
            description: 'Information Technology Department',
            budget: 1000000,
            location: {
                building: 'A',
                floor: '3',
                room: '301'
            }
        };

        const department = new Department(departmentData);
        const savedDepartment = await department.save();

        expect(savedDepartment._id).toBeDefined();
        expect(savedDepartment.name).toBe(departmentData.name);
        expect(savedDepartment.location.building).toBe(departmentData.location.building);
    });    test('should fail to create department with duplicate name', async () => {
        const departmentData = {
            name: 'IT Department',
            description: 'Information Technology'
        };

        const firstDepartment = await Department.create(departmentData);
        expect(firstDepartment.name).toBe(departmentData.name);

        try {
            await Department.create(departmentData);
            fail('Expected duplicate department creation to fail');
        } catch (error) {
            expect(error.name).toBe('MongoServerError');
            expect(error.code).toBe(11000);
        }

        const departments = await Department.find({ name: departmentData.name });
        expect(departments).toHaveLength(1);
    });

    test('should correctly count employees in department', async () => {
        const department = await Department.create({
            name: 'IT Department',
            description: 'Information Technology'
        });

        await Employee.create([
            {
                firstName: 'John',
                lastName: 'Doe',
                email: 'john@example.com',
                phoneNumber: '+380991234567',
                position: 'Developer',
                salary: 50000,
                department: department._id,
                dateOfBirth: new Date('1990-01-01'),
                dateOfHire: new Date('2020-01-01'),
                workExperience: 5,
                workHours: 40,
                salaryAccount: 'UA123456789'
            },
            {
                firstName: 'Jane',
                lastName: 'Smith',
                email: 'jane@example.com',
                phoneNumber: '+380997654321',
                position: 'Designer',
                salary: 45000,
                department: department._id,
                dateOfBirth: new Date('1992-01-01'),
                dateOfHire: new Date('2021-01-01'),
                workExperience: 3,
                workHours: 40,
                salaryAccount: 'UA987654321'
            }
        ]);

        const departmentWithCount = await Department.findById(department._id).populate('employeeCount');
        expect(departmentWithCount.employeeCount).toBe(2);
    });

    test('should validate budget is non-negative', async () => {
        const departmentData = {
            name: 'IT Department',
            description: 'Information Technology',
            budget: -1000 
        };

        const department = new Department(departmentData);
        let error;

        try {
            await department.save();
        } catch (err) {
            error = err;
        }

        expect(error).toBeDefined();
        expect(error.errors.budget).toBeDefined();
    });
});
