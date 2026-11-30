# rich-benchmark Specification

## Purpose
The benchmark compares AskBoard with AskUserQuestion on rich questions, the ones AskBoard exists for, as whole tasks with a scripted user and a checked result (FR-32, SM-1 to SM-4, SM-C1).

## Requirements

### Requirement: Rich cases
The benchmark SHALL define cases R1 (eight interdependent decisions, each with a recommended option), R2 (five choices whose options cite requirement IDs, with the text of the IDs in a file of the project) and R3 (a 12-row work-breakdown table in a file of the project, to review, correct in two estimates and approve), and run each in the AskBoard and the AskUserQuestion arm.

#### Scenario: The same task in both arms
- **WHEN** a rich run starts in either arm
- **THEN** the agent's prompt holds the same task, questions and reply format, differs only in the sentences naming the tool, and the arm's tools differ only by the tool itself and what AskBoard loads

#### Scenario: Equal batch sizes
- **WHEN** an AskUserQuestion run asks R1
- **THEN** its calls hold at most four questions each, and the AskBoard run is compared with it at the same questions

### Requirement: Scripted users and checked result
Every rich case SHALL have one scripted user for both arms, giving the same answers, and a reply format whose lines the benchmark compares with the expected values.

#### Scenario: A board of several questions and a table
- **WHEN** an AskBoard board holds several questions, or a question with a table
- **THEN** the answerer answers every question in one act by the planned option labels and sets the planned estimates in the table's rows named by key, whatever item IDs the agent chose

#### Scenario: A wrong or missing line
- **WHEN** the agent's final reply lacks a line or holds a value other than the expected one
- **THEN** the run is valid, is marked incomplete or incorrect, and names the line

#### Scenario: A question the script does not hold
- **WHEN** the agent asks a question whose options are not the planned ones
- **THEN** the run is invalid with that reason and is listed, never dropped

### Requirement: Rich report
The benchmark SHALL report, per case and arm, the valid runs of the runs made, the medians and ranges of tokens in, tokens out, turns and wall time, the run's own cost per question and per 100, and the runs correct; every invalid run with its reason; the spend; and the number of questions per session at which AskBoard's extra context pays for itself, or that it never does.

#### Scenario: AskBoard costs more per question
- **WHEN** the saving per question net of AskBoard's extra context is zero or negative
- **THEN** the report says AskBoard pays for itself at no number of questions
