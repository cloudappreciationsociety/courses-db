BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

/* ===================================================================
   Reference data
   =================================================================== */

-- All accounts use the password 123456.
INSERT INTO
    app_user (university_id, net_id, first_name, last_name, password, role)
VALUES
    ('N64820584', 'sk1', 'Sarah', 'Kendall', crypt('123456', gen_salt('bf')), 'instructor'),
    ('N29842114', 'sc1', 'Sam', 'Campbell', crypt('123456', gen_salt('bf')), 'instructor'),
    ('N19342150', 'cw1', 'Claudia', 'Winkleman', crypt('123456', gen_salt('bf')), 'instructor'),
    ('N19332159', 'bc1', 'Bridget', 'Christie', crypt('123456', gen_salt('bf')), 'instructor'),
    ('N69332159', 'az1', 'Andy', 'Zaltzman', crypt('123456', gen_salt('bf')), 'instructor'),
    ('N00000001', 'jw1', 'Josh', 'Widdicombe', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000002', 'ja1', 'James', 'Acaster', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000003', 'rc1', 'Roisin', 'Conaty', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000004', 'rr1', 'Romesh', 'Ranganathan', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000005', 'tk1', 'Tim', 'Key', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000006', 'rb1', 'Rob', 'Beckett', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000007', 'ls1', 'Lou', 'Sanders', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000008', 'eg1', 'Ed', 'Gamble', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000009', 'sd1', 'Sophie', 'Duker', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000010', 'nk1', 'Nish', 'Kumar', crypt('123456', gen_salt('bf')), 'student'),
    ('N00000011', 'mm1', 'Mae', 'Martin', crypt('123456', gen_salt('bf')), 'student'),
    ('N10000000', 'gd1', 'Greg', 'Davies', crypt('123456', gen_salt('bf')), 'admin'),
    ('N10000001', 'ah1', 'Alex', 'Horne', crypt('123456', gen_salt('bf')), 'admin')
ON CONFLICT DO NOTHING;

INSERT INTO
    grade_scale (grade, grade_points)
VALUES
    ('A', 4.000),
    ('A-', 3.667),
    ('B+', 3.333),
    ('B', 3.000),
    ('B-', 2.667),
    ('C+', 2.333),
    ('C', 2.000),
    ('C-', 1.667),
    ('D+', 1.333),
    ('D', 1.000),
    ('F', 0.000),
    ('P', NULL), -- Pass
    ('W', NULL), -- Withdrew
    ('***', NULL) -- In progress
ON CONFLICT DO NOTHING;

INSERT INTO
    school (school_id, name)
VALUES
    ('TANDON', 'Tandon School of Engineering'),
    ('COURANT', 'Courant Institute School of Mathematics, Computing, and Data Science')
ON CONFLICT DO NOTHING;

INSERT INTO
    subject (subject_id, name, school_id)
VALUES
    ('CS-UY', 'Computer Science', 'TANDON'),
    ('MA-UY', 'Mathematics', 'TANDON')
ON CONFLICT DO NOTHING;

INSERT INTO
    session (session_id, semester, year, start_date, end_date)
VALUES
    ('F25', 'fall', 2025, '2025-09-01', '2025-12-13'),
    ('S26', 'spring', 2026, '2026-01-20', '2026-05-13'),
    ('F26', 'fall', 2026, '2026-09-01', '2026-12-13')
ON CONFLICT DO NOTHING;

INSERT INTO
    campus (campus_id, name)
VALUES
    ('BK', 'Brooklyn Campus'),
    ('WSQ', 'Washington Square')
ON CONFLICT DO NOTHING;

INSERT INTO
    building (building_id, name, campus_id)
VALUES
    ('JAB', 'Jacobs Hall, 6 MetroTech', 'BK'),
    ('2MTC', '2 MetroTech Center', 'BK'),
    ('5MTC', '5 MetroTech Center', 'BK')
ON CONFLICT DO NOTHING;

INSERT INTO
    classroom (building_id, room_number)
VALUES
    ('JAB', '201'),
    ('JAB', '205'),
    ('JAB', '215'),
    ('JAB', '404'),
    ('JAB', '774'),
    ('JAB', '773'),
    ('2MTC', '909'),
    ('2MTC', '817'),
    ('5MTC', 'AUD')
ON CONFLICT DO NOTHING;

INSERT INTO
    course (
        course_id, title, credits,
        description,
        requires_dept_consent, career_level, subject_id
    )
VALUES
    (
        'CS-UY 3083', 'Introduction to Databases', 3.0,
        'This course introduces database systems and their approach as a mechanism to model the real world. The course covers data models (relational, object-oriented), physical database design, query languages, query processing and optimization, as well as transaction management techniques. Implementation issues, object oriented and distributed databases also are introduced.',
        false, 'undergrad', 'CS-UY'
    ),
    (
        'CS-UY 1134', 'Data Structures and Algorithms', 4.0,
        'This course covers abstract data types and the implementation and use of standard data structures along with fundamental algorithms and the basics of algorithm analysis.',
        false, 'undergrad', 'CS-UY'
    ),
    (
        'CS-UY 2124', 'Object Oriented Programming', 4.0,
        'This intermediate-level programming course teaches object-oriented programming in C++. Topics: Pointers, dynamic memory allocation and recursion. Classes and objects including constructors, destructors, methods (member functions) and data members. Access and the interface to relationships of classes including composition, association and inheritance. Polymorphism through function overloading operators. Inheritance and templates. Use of the standard template library containers and algorithms.',
        false, 'undergrad', 'CS-UY'
    ),
    (
        'CS-UY 2214', 'Computer Architecture and Organization', 4.0,
        'This course covers a top-down approach to computer design. Topics: Computer architecture, introduction to assembly language programming and machine language set design. Computer organization, logical modules; CPU, memory and I/O units. Instruction cycles, the datapath and control unit. Hardwiring and microprogramming. The memory subsystem and timing. I/O interface, interrupts, programmed I/O and DMA. Introduction to pipelining and memory hierarchies. Fundamentals of computer networks.',
        false, 'undergrad', 'CS-UY'
    ),
    (
        'MA-UY 2314', 'Discrete Mathematics', 4.0,
        'Logic, proofs, set theory, functions, relations, asymptotic notation, recurrences, modeling computation, graph theory.',
        false, 'undergrad', 'MA-UY'
    ),
    -- Test: requires department consent -> becomes a pending request, stays in the cart.
    (
        'CS-UY 4999', 'Independent Study', 3.0,
        'Supervised independent research or project work on a topic agreed with a faculty member. Requires department consent.',
        true, 'undergrad', 'CS-UY'
    )

ON CONFLICT DO NOTHING;

INSERT INTO
    time_slot (time_slot_id, start_time, end_time)
VALUES
    ('M,W', '08:00', '10:50'),
    ('M,W', '09:30', '10:50'),
    ('M,W', '10:00', '11:20'), 
    ('M,W', '11:00', '12:20'),
    ('M,W', '15:30', '16:50'),
    ('T,Th', '10:00', '11:50'),
    ('T,Th', '14:00', '15:20'),
    ('T,Th', '16:30', '17:50'),
    ('Th', '18:00', '20:30'),
    ('F', '08:00', '10:50'),
    ('F', '08:00', '09:50'),
    ('F', '10:00', '11:50'),
    ('F', '12:00', '13:50'),
    ('F', '14:00', '16:50')
ON CONFLICT DO NOTHING;

/* ===================================================================
   Prerequisites
   =================================================================== */

CREATE OR REPLACE FUNCTION pg_temp.add_prereq(p_course TEXT, p_rule JSONB, p_parent INTEGER DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_id    INTEGER; -- generated ID of the node just created, used as the parent of its children
    v_child JSONB;
BEGIN
    IF p_parent IS NULL AND EXISTS (SELECT 1 FROM prerequisite WHERE course_id = p_course) THEN
        RETURN;
    END IF;

    INSERT INTO prerequisite (course_id, prereq_type, parent_prereq_id, target_course_id, min_grade)
    VALUES (p_course, p_rule->>'type', p_parent, p_rule->>'course', p_rule->>'min_grade')
    RETURNING prereq_id INTO v_id;

    FOR v_child IN
        SELECT jsonb_array_elements(COALESCE(p_rule->'children', '[]'::jsonb))
    LOOP
        PERFORM pg_temp.add_prereq(p_course, v_child, v_id);
    END LOOP;
END;
$$;

-- CS-UY 2124: CS-UY 1134 (C or better)
SELECT pg_temp.add_prereq('CS-UY 2124', '{"type": "course", "course": "CS-UY 1134", "min_grade": "C"}');

-- CS-UY 2214: CS-UY 1134 AND CS-UY 2124 AND MA-UY 2314 (C- or better)
SELECT pg_temp.add_prereq(
    'CS-UY 2214',
    '{
        "type": "and",
        "children": [
            {"type": "course", "course": "CS-UY 1134", "min_grade": "C-"},
            {"type": "course", "course": "CS-UY 2124", "min_grade": "C-"},
            {"type": "course", "course": "MA-UY 2314", "min_grade": "C-"}
        ]
    }'
);

-- CS-UY 3083: CS-UY 1134 AND CS-UY 2124 (C- or better)
SELECT pg_temp.add_prereq(
    'CS-UY 3083',
    '{
        "type": "and",
        "children": [
            {"type": "course", "course": "CS-UY 1134", "min_grade": "C-"},
            {"type": "course", "course": "CS-UY 2124", "min_grade": "C-"}
        ]
    }'
);


INSERT INTO
    section (
        course_id, section_code, session_id,
        component, instruction_mode,
        notes,
        capacity,
        building_id, room_number,
        time_slot_id, start_time, end_time
    )
VALUES
    (
        'CS-UY 1134', 'ALEC', 'F25',
        'lecture', 'in_person',
        'Enrollment is limited to SOE Undergrad students in Comp Sci, Comp Eng, Electrical Eng, Elect & Comp Eng, Math, Math/Physics Undeclared, Abu Dhabi, Shanghai, and minors in Comp Sci, Cyber Security, or Game Eng. All others, copy and paste this link:https://bit.ly/CSECrossRegistrationFall26UY',
        40,
        'JAB', '215',
        'M,W', '11:00', '12:20'
    ),
    (
        'CS-UY 1134', 'ALEC', 'S26',
        'lecture', 'in_person',
        'Enrollment is limited to SOE Undergrad students in Comp Sci, Comp Eng, Electrical Eng, Elect & Comp Eng, Math, Math/Physics Undeclared, Abu Dhabi, Shanghai, and minors in Comp Sci, Cyber Security, or Game Eng. All others, copy and paste this link:https://bit.ly/CSECrossRegistrationFall26UY',
        40,
        'JAB', '404',
        'M,W', '11:00', '12:20'
    ),
    (
        'CS-UY 2124', 'ALEC', 'S26',
        'lecture', 'in_person',
        'Enrollment is limited to SOE Undergrad students in Comp Sci, Comp Eng, Elect & Comp Eng, Math, Math/CS, Math/Physics Undeclared and minors in Comp Sci, Cyber Security or Game Eng. All others, copy and paste this link:https://bit.ly/CSECrossRegistrationFall26UY',
        50,
        '2MTC', '817',
        'M,W', '09:30', '10:50'
    ),
    (
        'MA-UY 2314', 'ALEC', 'F25',
        'lecture', 'in_person',
        NULL,
        40,
        'JAB', '205',
        'M,W', '09:30', '10:50'
    ),
    -- F26 (the enrolling session)
    (
        'CS-UY 3083', 'A', 'F26',
        'lecture', 'in_person',
        'Enrollment is limited to School of Engineering Undergraduate students in Computer Science, Computer Engineering, Electrical & Computer Engineering, Math, Math/Physics, Math/CS, Abu Dhabi, Shanghai and Data Science and minor in Computer Science. All others, copy and paste this link: https://bit.ly/CSECrossRegistrationFall26UY',
        30,
        '2MTC', '909',
        'M,W', '15:30', '16:50'
    ),
    (
        'CS-UY 3083', 'B', 'F26',
        'lecture', 'in_person',
        'Enrollment is limited to School of Engineering Undergraduate students in Computer Science, Computer Engineering, Electrical & Computer Engineering, Math, Math/Physics, Math/CS, Abu Dhabi, Shanghai and Data Science and minor in Computer Science. All others, copy and paste this link: https://bit.ly/CSECrossRegistrationFall26UY',
        2,
        '2MTC', '909',
        'T,Th', '14:00', '15:20'
    ),
    (
        'CS-UY 1134', 'ALEC', 'F26',
        'lecture', 'in_person',
        'Enrollment is limited to SOE Undergrad students in Comp Sci, Comp Eng, Electrical Eng, Elect & Comp Eng, Math, Math/Physics Undeclared, Abu Dhabi, Shanghai, and minors in Comp Sci, Cyber Security, or Game Eng. All others, copy and paste this link:https://bit.ly/CSECrossRegistrationFall26UY',
        40,
        'JAB', '215',
        'M,W', '11:00', '12:20'
    ),
    (
        'CS-UY 1134', 'LAB1', 'F26',
        'laboratory', 'in_person',
        NULL,
        40,
        'JAB', '201',
        'F', '08:00', '10:50'
    ),
    (
        'CS-UY 2124', 'ALEC', 'F26',
        'lecture', 'in_person',
        'Enrollment is limited to SOE Undergrad students in Comp Sci, Comp Eng, Elect & Comp Eng, Math, Math/CS, Math/Physics Undeclared and minors in Comp Sci, Cyber Security or Game Eng. All others, copy and paste this link:https://bit.ly/CSECrossRegistrationFall26UY',
        50,
        '2MTC', '817',
        'M,W', '09:30', '10:50'
    ),
    (
        'CS-UY 2124', 'LAB1', 'F26',
        'laboratory', 'in_person',
        NULL,
        30,
        'JAB', '774',
        'F', '08:00', '10:50'
    ),
    (
        'CS-UY 2124', 'LAB7', 'F26',
        'laboratory', 'in_person',
        NULL,
        30,
        'JAB', '773',
        'F', '14:00', '16:50'
    ),
    (
        'CS-UY 2124', 'LAB2', 'F26',
        'laboratory', 'in_person',
        NULL,
        1,
        'JAB', '215',
        'F', '10:00', '11:50'
    ),
    (
        'CS-UY 2214', 'ALEC', 'F26',
        'lecture', 'in_person',
        'Enrollment is limited to the School of Engineering Undergrad Comp Sci, Comp Eng, Electrical & Comp Eng, Math, Math/Physics, Math/CS, Abu Dhabi, Shanghai and Data Sci and minors in Comp Sci, Cyber Security, Math. All others, copy and paste this link: https://bit.ly/CSECrossRegistrationFall26UY',
        100,
        '5MTC', 'AUD',
        'T,Th', '10:00', '11:50'
    ),
    (
        'CS-UY 2214', 'REC1', 'F26',
        'recitation', 'in_person',
        NULL,
        30,
        'JAB', '774',
        'F', '10:00', '11:50'
    ),
    (
        'CS-UY 2214', 'REC2', 'F26',
        'recitation', 'in_person',
        NULL,
        30,
        'JAB', '773',
        'F', '12:00', '13:50'
    ),
    (
        'MA-UY 2314', 'ALEC', 'F26',
        'lecture', 'in_person',
        NULL,
        40,
        'JAB', '205',
        'M,W', '10:00', '11:20'
    ),
    (
        'CS-UY 4999', 'A', 'F26',
        'lecture', 'online',
        'Contact the department before registering.',
        5,
        NULL, NULL,
        'Th', '18:00', '20:30'
    )
ON CONFLICT DO NOTHING;

-- Sections that are not open
INSERT INTO
    section (
        course_id, section_code, session_id,
        component, instruction_mode,
        notes, capacity, status,
        building_id, room_number,
        time_slot_id, start_time, end_time
    )
VALUES
    (
        'CS-UY 1134', 'LAB2', 'F26',
        'laboratory', 'in_person',
        'Canceled.', 40, 'canceled',
        'JAB', '201',
        'F', '10:00', '11:50'
    ),
    (
        'CS-UY 1134', 'LAB3', 'F26',
        'laboratory', 'in_person',
        'Closed by the department.', 40, 'closed',
        'JAB', '205',
        'F', '12:00', '13:50'
    )
ON CONFLICT DO NOTHING;

/* ===================================================================
   Students, instructors, history
   =================================================================== */

CREATE OR REPLACE FUNCTION pg_temp.section(p_course TEXT, p_code TEXT, p_session TEXT)
RETURNS INTEGER LANGUAGE sql STABLE AS $$
    SELECT section_id FROM section
    WHERE course_id = p_course AND section_code = p_code
      AND session_id = p_session;
$$;

INSERT INTO
    student (university_id, career_level, total_credits)
VALUES
    ('N00000001', 'undergrad', 62.0),
    ('N00000002', 'undergrad', 58.0),
    ('N00000003', 'undergrad', 12.0),
    ('N00000004', 'grad', 12.0),
    ('N00000005', 'undergrad', 6.0),
    ('N00000006', 'undergrad', 30.0),
    ('N00000007', 'undergrad', 30.0),
    ('N00000008', 'undergrad', 45.0),
    ('N00000009', 'undergrad', 20.0),
    ('N00000010', 'undergrad', 44.0),
    ('N00000011', 'undergrad', 30.0)
ON CONFLICT DO NOTHING;

INSERT INTO
    teaches (instructor_id, section_id)
VALUES
    ('N29842114', pg_temp.section('CS-UY 1134', 'ALEC', 'S26')),
    ('N29842114', pg_temp.section('CS-UY 1134', 'ALEC', 'F25')),
    ('N69332159', pg_temp.section('MA-UY 2314', 'ALEC', 'F25')),
    ('N64820584', pg_temp.section('CS-UY 3083', 'A', 'F26')),
    ('N64820584', pg_temp.section('CS-UY 3083', 'B', 'F26')),
    ('N29842114', pg_temp.section('CS-UY 1134', 'ALEC', 'F26')),
    ('N29842114', pg_temp.section('CS-UY 1134', 'LAB1', 'F26')),
    ('N29842114', pg_temp.section('CS-UY 1134', 'LAB2', 'F26')),
    ('N29842114', pg_temp.section('CS-UY 1134', 'LAB3', 'F26')),
    ('N19342150', pg_temp.section('CS-UY 2124', 'ALEC', 'F26')),
    ('N19342150', pg_temp.section('CS-UY 2124', 'LAB1', 'F26')),
    ('N19342150', pg_temp.section('CS-UY 2124', 'LAB2', 'F26')),
    ('N19342150', pg_temp.section('CS-UY 2124', 'LAB7', 'F26')),
    ('N19332159', pg_temp.section('CS-UY 2214', 'ALEC', 'F26')),
    ('N19332159', pg_temp.section('CS-UY 2214', 'REC1', 'F26')),
    ('N19332159', pg_temp.section('CS-UY 2214', 'REC2', 'F26')),
    ('N69332159', pg_temp.section('MA-UY 2314', 'ALEC', 'F26')),
    ('N69332159', pg_temp.section('CS-UY 4999', 'A', 'F26'))
ON CONFLICT DO NOTHING;

INSERT INTO
    takes (student_id, section_id, status, waitlist_position, grade)
VALUES
    ('N00000001', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'A-'),
    ('N00000001', pg_temp.section('MA-UY 2314', 'ALEC', 'F25'), 'completed', NULL, 'B'),
    ('N00000001', pg_temp.section('CS-UY 2124', 'ALEC', 'S26'), 'completed', NULL, 'B+'),
    ('N00000002', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'B'),
    ('N00000002', pg_temp.section('CS-UY 2124', 'ALEC', 'S26'), 'completed', NULL, 'C-'),
    ('N00000004', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'F'),
    ('N00000004', pg_temp.section('CS-UY 1134', 'ALEC', 'S26'), 'completed', NULL, 'D'),
    ('N00000005', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'B'),
    ('N00000005', pg_temp.section('CS-UY 2124', 'ALEC', 'F26'), 'enrolled', NULL, NULL),
    ('N00000005', pg_temp.section('CS-UY 2124', 'LAB1', 'F26'), 'enrolled', NULL, NULL),
    ('N00000006', pg_temp.section('CS-UY 2124', 'LAB2', 'F26'), 'enrolled', NULL, NULL),
    ('N00000007', pg_temp.section('CS-UY 3083', 'B', 'F26'), 'enrolled', NULL, NULL),
    ('N00000011', pg_temp.section('CS-UY 3083', 'B', 'F26'), 'enrolled', NULL, NULL),
    ('N00000008', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'B+'),
    ('N00000008', pg_temp.section('CS-UY 2124', 'ALEC', 'S26'), 'completed', NULL, 'B'),
    ('N00000009', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'A'),
    ('N00000010', pg_temp.section('CS-UY 1134', 'ALEC', 'F25'), 'completed', NULL, 'B'),
    ('N00000010', pg_temp.section('CS-UY 2124', 'ALEC', 'S26'), 'completed', NULL, 'B-'),
    ('N00000010', pg_temp.section('CS-UY 3083', 'B', 'F26'), 'waitlisted', 1, NULL)
ON CONFLICT DO NOTHING;

UPDATE section s SET
    enrolled_count = (
        SELECT count(*)
        FROM takes t
        WHERE t.section_id = s.section_id AND t.status = 'enrolled'
    ),
    waitlist_count = (
        SELECT count(*)
        FROM takes t
        WHERE t.section_id = s.section_id AND t.status = 'waitlisted'
    );

UPDATE section s SET status =
    CASE
        WHEN s.waitlist_count > 0 OR s.enrolled_count >= s.capacity THEN 'waitlist'
        ELSE 'open'
    END
WHERE s.status IN ('open', 'waitlist');

COMMIT;