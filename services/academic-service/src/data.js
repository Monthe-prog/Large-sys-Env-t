const students = [
  {
    id: 'stu-1001',
    name: 'Sam Student',
    email: 'student@example.test',
    programme: 'Computer Science',
    level: 300,
  },
  {
    id: 'stu-1002',
    name: 'Nora Networks',
    email: 'nora.networks@example.test',
    programme: 'Information Systems',
    level: 200,
  },
  {
    id: 'stu-1003',
    name: 'Tayo Tables',
    email: 'tayo.tables@example.test',
    programme: 'Software Engineering',
    level: 400,
  },
];

const courses = [
  {
    id: 'csc-301',
    code: 'CSC301',
    title: 'Large System Environments',
    creditUnits: 3,
  },
  {
    id: 'csc-302',
    code: 'CSC302',
    title: 'Distributed Systems',
    creditUnits: 3,
  },
];

function searchStudents(query = '') {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return students;

  return students.filter((student) => {
    return [student.name, student.email, student.programme]
      .some((value) => value.toLowerCase().includes(normalizedQuery));
  });
}

function findStudent(studentId) {
  return students.find((student) => student.id === studentId);
}

module.exports = { courses, findStudent, searchStudents };
