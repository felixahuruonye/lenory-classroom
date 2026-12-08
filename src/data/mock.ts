import type {
  User,
  Classroom,
  Invitation,
  ClassroomMember,
  PracticalSession,
  CodeFile,
  ChatMessage,
  AttendanceRecord,
  ClassroomFile,
  ActivityItem,
} from '../types'

export const DEMO_LECTURER: User = {
  id: 'user-lecturer-1',
  email: 'adeola.okonkwo@unilag.edu.ng',
  fullName: 'Dr. Adeola Okonkwo',
  lenoryId: 'LEN-88421',
  avatarUrl: undefined,
  role: 'lecturer',
  institution: 'University of Lagos',
}

export const DEMO_STUDENTS: User[] = [
  {
    id: 'user-student-1',
    email: 'chioma.eze@student.unilag.edu.ng',
    fullName: 'Chioma Eze',
    lenoryId: 'LEN-90122',
    role: 'student',
    institution: 'University of Lagos',
  },
  {
    id: 'user-student-2',
    email: 'ibrahim.bello@student.unilag.edu.ng',
    fullName: 'Ibrahim Bello',
    lenoryId: 'LEN-90345',
    role: 'student',
    institution: 'University of Lagos',
  },
  {
    id: 'user-student-3',
    email: 'funke.adebayo@student.unilag.edu.ng',
    fullName: 'Funke Adebayo',
    lenoryId: 'LEN-90789',
    role: 'student',
    institution: 'University of Lagos',
  },
  {
    id: 'user-student-4',
    email: 'tunde.ogunleye@student.unilag.edu.ng',
    fullName: 'Tunde Ogunleye',
    lenoryId: 'LEN-91201',
    role: 'student',
    institution: 'University of Lagos',
  },
]

export const MOCK_CLASSROOMS: Classroom[] = [
  {
    id: 'cls-1',
    name: 'Java Programming Practical',
    subject: 'Programming',
    courseCode: 'COS 104',
    description: 'Hands-on practical sessions for Introduction to Programming using Java. Focus on OOP, collections, and problem solving.',
    institution: 'University of Lagos',
    visibility: 'invite-only',
    lecturerId: 'user-lecturer-1',
    lecturerName: 'Dr. Adeola Okonkwo',
    studentCount: 28,
    status: 'active',
    createdAt: '2026-09-15T10:00:00Z',
    nextSessionAt: '2026-12-08T09:00:00Z',
  },
  {
    id: 'cls-2',
    name: 'Web Development Lab',
    subject: 'Web Development',
    courseCode: 'COS 214',
    description: 'Frontend and backend web development practicals with modern tooling.',
    institution: 'University of Lagos',
    visibility: 'invite-only',
    lecturerId: 'user-lecturer-1',
    lecturerName: 'Dr. Adeola Okonkwo',
    studentCount: 32,
    status: 'active',
    createdAt: '2026-09-20T14:00:00Z',
    nextSessionAt: '2026-12-10T11:00:00Z',
  },
  {
    id: 'cls-3',
    name: 'Database Management Systems',
    subject: 'Databases',
    courseCode: 'COS 301',
    description: 'SQL, relational design, and practical database administration.',
    institution: 'University of Lagos',
    visibility: 'private',
    lecturerId: 'user-lecturer-1',
    lecturerName: 'Dr. Adeola Okonkwo',
    studentCount: 24,
    status: 'active',
    createdAt: '2026-10-01T09:00:00Z',
  },
]

export const MOCK_INVITATIONS: Invitation[] = [
  {
    id: 'inv-1',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    subject: 'Programming',
    lecturerName: 'Dr. Adeola Okonkwo',
    invitedEmail: 'chioma.eze@student.unilag.edu.ng',
    invitedLenoryId: 'LEN-90122',
    status: 'accepted',
    createdAt: '2026-09-16T08:00:00Z',
    expiresAt: '2026-12-31T23:59:59Z',
  },
  {
    id: 'inv-2',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    subject: 'Programming',
    lecturerName: 'Dr. Adeola Okonkwo',
    invitedLenoryId: 'LEN-90345',
    status: 'accepted',
    createdAt: '2026-09-16T08:05:00Z',
    expiresAt: '2026-12-31T23:59:59Z',
  },
  {
    id: 'inv-3',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    subject: 'Programming',
    lecturerName: 'Dr. Adeola Okonkwo',
    invitedEmail: 'new.student@student.unilag.edu.ng',
    status: 'pending',
    createdAt: '2026-12-05T10:00:00Z',
    expiresAt: '2026-12-20T23:59:59Z',
  },
  {
    id: 'inv-4',
    classroomId: 'cls-2',
    classroomName: 'Web Development Lab',
    subject: 'Web Development',
    lecturerName: 'Dr. Adeola Okonkwo',
    invitedLenoryId: 'LEN-90122',
    status: 'pending',
    createdAt: '2026-12-06T12:00:00Z',
    expiresAt: '2026-12-25T23:59:59Z',
  },
]

export const MOCK_MEMBERS: ClassroomMember[] = [
  {
    id: 'mem-1',
    userId: 'user-student-1',
    fullName: 'Chioma Eze',
    email: 'chioma.eze@student.unilag.edu.ng',
    lenoryId: 'LEN-90122',
    status: 'active',
    joinedAt: '2026-09-17T09:00:00Z',
    role: 'student',
  },
  {
    id: 'mem-2',
    userId: 'user-student-2',
    fullName: 'Ibrahim Bello',
    email: 'ibrahim.bello@student.unilag.edu.ng',
    lenoryId: 'LEN-90345',
    status: 'active',
    joinedAt: '2026-09-17T09:15:00Z',
    role: 'student',
  },
  {
    id: 'mem-3',
    userId: 'user-student-3',
    fullName: 'Funke Adebayo',
    email: 'funke.adebayo@student.unilag.edu.ng',
    lenoryId: 'LEN-90789',
    status: 'active',
    joinedAt: '2026-09-18T11:00:00Z',
    role: 'student',
  },
  {
    id: 'mem-4',
    userId: 'user-student-4',
    fullName: 'Tunde Ogunleye',
    email: 'tunde.ogunleye@student.unilag.edu.ng',
    lenoryId: 'LEN-91201',
    status: 'active',
    joinedAt: '2026-09-20T14:00:00Z',
    role: 'student',
  },
]

export const MOCK_SESSIONS: PracticalSession[] = [
  {
    id: 'ses-1',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    title: 'OOP — Classes & Objects',
    subject: 'Programming',
    scheduledAt: '2026-12-08T09:00:00Z',
    status: 'scheduled',
    studentCount: 0,
    recordingEnabled: true,
    bridgeConnected: false,
  },
  {
    id: 'ses-2',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    title: 'Collections Framework',
    subject: 'Programming',
    scheduledAt: '2026-12-01T09:00:00Z',
    startedAt: '2026-12-01T09:05:00Z',
    endedAt: '2026-12-01T11:00:00Z',
    status: 'ended',
    studentCount: 24,
    recordingEnabled: true,
    bridgeConnected: true,
  },
  {
    id: 'ses-3',
    classroomId: 'cls-2',
    classroomName: 'Web Development Lab',
    title: 'React Components & Hooks',
    subject: 'Web Development',
    scheduledAt: '2026-12-10T11:00:00Z',
    status: 'scheduled',
    studentCount: 0,
    recordingEnabled: false,
    bridgeConnected: false,
  },
  {
    id: 'ses-live',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
    title: 'Exception Handling & File I/O',
    subject: 'Programming',
    scheduledAt: '2026-12-07T14:00:00Z',
    startedAt: '2026-12-07T14:02:00Z',
    status: 'live',
    studentCount: 18,
    recordingEnabled: true,
    bridgeConnected: true,
  },
]

export const MOCK_JAVA_FILES: CodeFile[] = [
  {
    path: 'Java-Practical/Main.java',
    name: 'Main.java',
    language: 'java',
    isPublished: true,
    content: `package com.lenory.practical;

import java.util.Scanner;

/**
 * Exception Handling & File I/O Practical
 * COS 104 — Java Programming
 */
public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        StudentManager manager = new StudentManager();

        try {
            System.out.println("=== Student Records System ===");
            manager.loadFromFile("students.txt");

            System.out.print("Enter student name: ");
            String name = scanner.nextLine();

            System.out.print("Enter student ID: ");
            String id = scanner.nextLine();

            Student student = new Student(name, id);
            manager.addStudent(student);
            manager.saveToFile("students.txt");

            System.out.println("Student saved successfully!");
        } catch (StudentException e) {
            System.err.println("Error: " + e.getMessage());
        } catch (Exception e) {
            System.err.println("Unexpected error: " + e.getMessage());
        } finally {
            scanner.close();
            System.out.println("Program finished.");
        }
    }
}
`,
  },
  {
    path: 'Java-Practical/Student.java',
    name: 'Student.java',
    language: 'java',
    isPublished: true,
    content: `package com.lenory.practical;

/**
 * Student entity class
 */
public class Student {
    private String name;
    private String studentId;
    private double gpa;

    public Student(String name, String studentId) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Name cannot be empty");
        }
        if (studentId == null || studentId.trim().isEmpty()) {
            throw new IllegalArgumentException("Student ID cannot be empty");
        }
        this.name = name.trim();
        this.studentId = studentId.trim();
        this.gpa = 0.0;
    }

    public String getName() {
        return name;
    }

    public String getStudentId() {
        return studentId;
    }

    public double getGpa() {
        return gpa;
    }

    public void setGpa(double gpa) {
        if (gpa < 0.0 || gpa > 5.0) {
            throw new IllegalArgumentException("GPA must be between 0.0 and 5.0");
        }
        this.gpa = gpa;
    }

    @Override
    public String toString() {
        return String.format("Student{id='%s', name='%s', gpa=%.2f}",
            studentId, name, gpa);
    }
}
`,
  },
  {
    path: 'Java-Practical/StudentManager.java',
    name: 'StudentManager.java',
    language: 'java',
    isPublished: true,
    content: `package com.lenory.practical;

import java.io.*;
import java.util.ArrayList;
import java.util.List;

/**
 * Manages student records with file persistence
 */
public class StudentManager {
    private List<Student> students;

    public StudentManager() {
        this.students = new ArrayList<>();
    }

    public void addStudent(Student student) throws StudentException {
        for (Student s : students) {
            if (s.getStudentId().equals(student.getStudentId())) {
                throw new StudentException("Student with ID " + student.getStudentId() + " already exists");
            }
        }
        students.add(student);
    }

    public void loadFromFile(String filename) throws StudentException {
        File file = new File(filename);
        if (!file.exists()) {
            return; // First run — no file yet
        }
        try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String[] parts = line.split(",");
                if (parts.length >= 2) {
                    Student s = new Student(parts[0], parts[1]);
                    if (parts.length >= 3) {
                        s.setGpa(Double.parseDouble(parts[2]));
                    }
                    students.add(s);
                }
            }
        } catch (IOException e) {
            throw new StudentException("Failed to load students: " + e.getMessage());
        }
    }

    public void saveToFile(String filename) throws StudentException {
        try (PrintWriter writer = new PrintWriter(new FileWriter(filename))) {
            for (Student s : students) {
                writer.println(s.getName() + "," + s.getStudentId() + "," + s.getGpa());
            }
        } catch (IOException e) {
            throw new StudentException("Failed to save students: " + e.getMessage());
        }
    }

    public List<Student> getStudents() {
        return new ArrayList<>(students);
    }
}
`,
  },
  {
    path: 'Java-Practical/StudentException.java',
    name: 'StudentException.java',
    language: 'java',
    isPublished: false,
    content: `package com.lenory.practical;

/**
 * Custom exception for student-related errors
 */
public class StudentException extends Exception {
    public StudentException(String message) {
        super(message);
    }

    public StudentException(String message, Throwable cause) {
        super(message, cause);
    }
}
`,
  },
]

export const MOCK_CHAT: ChatMessage[] = [
  {
    id: 'msg-1',
    sessionId: 'ses-live',
    userId: 'user-lecturer-1',
    userName: 'Dr. Adeola Okonkwo',
    role: 'lecturer',
    content: 'Welcome everyone. Today we are covering Exception Handling and File I/O. Please follow along with the code.',
    timestamp: '2026-12-07T14:03:00Z',
    isAnnouncement: true,
  },
  {
    id: 'msg-2',
    sessionId: 'ses-live',
    userId: 'user-student-1',
    userName: 'Chioma Eze',
    role: 'student',
    content: 'Good afternoon, ma. Ready!',
    timestamp: '2026-12-07T14:04:00Z',
  },
  {
    id: 'msg-3',
    sessionId: 'ses-live',
    userId: 'user-student-2',
    userName: 'Ibrahim Bello',
    role: 'student',
    content: 'Please which file should we open first?',
    timestamp: '2026-12-07T14:05:00Z',
  },
  {
    id: 'msg-4',
    sessionId: 'ses-live',
    userId: 'user-lecturer-1',
    userName: 'Dr. Adeola Okonkwo',
    role: 'lecturer',
    content: 'Start with Main.java. I have published the project files. Use Follow Lecturer to stay on the active file.',
    timestamp: '2026-12-07T14:06:00Z',
  },
]

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'att-1',
    sessionId: 'ses-2',
    userId: 'user-student-1',
    userName: 'Chioma Eze',
    joinedAt: '2026-12-01T09:05:00Z',
    leftAt: '2026-12-01T11:00:00Z',
    durationMinutes: 115,
  },
  {
    id: 'att-2',
    sessionId: 'ses-2',
    userId: 'user-student-2',
    userName: 'Ibrahim Bello',
    joinedAt: '2026-12-01T09:08:00Z',
    leftAt: '2026-12-01T10:45:00Z',
    durationMinutes: 97,
  },
]

export const MOCK_FILES: ClassroomFile[] = [
  {
    id: 'file-1',
    classroomId: 'cls-1',
    name: 'COS104_Practical_Guide.pdf',
    size: 2450000,
    type: 'application/pdf',
    uploadedBy: 'Dr. Adeola Okonkwo',
    uploadedAt: '2026-09-20T10:00:00Z',
  },
  {
    id: 'file-2',
    classroomId: 'cls-1',
    name: 'Lab_Exercises_Week8.zip',
    size: 890000,
    type: 'application/zip',
    uploadedBy: 'Dr. Adeola Okonkwo',
    uploadedAt: '2026-12-01T12:00:00Z',
  },
  {
    id: 'file-3',
    classroomId: 'cls-1',
    name: 'Exception_Handling_Slides.pdf',
    size: 3200000,
    type: 'application/pdf',
    uploadedBy: 'Dr. Adeola Okonkwo',
    uploadedAt: '2026-12-07T13:30:00Z',
  },
]

export const MOCK_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    type: 'session_started',
    message: 'Practical session "Exception Handling & File I/O" started',
    timestamp: '2026-12-07T14:02:00Z',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
  },
  {
    id: 'act-2',
    type: 'join',
    message: 'Chioma Eze joined the live session',
    timestamp: '2026-12-07T14:03:00Z',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
  },
  {
    id: 'act-3',
    type: 'invite_accepted',
    message: 'Ibrahim Bello accepted invitation to Java Programming Practical',
    timestamp: '2026-12-06T16:00:00Z',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
  },
  {
    id: 'act-4',
    type: 'file_shared',
    message: 'Exception_Handling_Slides.pdf shared in Java Programming Practical',
    timestamp: '2026-12-07T13:30:00Z',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
  },
  {
    id: 'act-5',
    type: 'session_ended',
    message: 'Collections Framework session ended — 24 students attended',
    timestamp: '2026-12-01T11:00:00Z',
    classroomId: 'cls-1',
    classroomName: 'Java Programming Practical',
  },
]
