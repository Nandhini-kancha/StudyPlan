const { db } = require("../../database.js");

/**
 * Escapes a field according to standard RFC 4180 CSV specifications.
 * Wraps fields in double quotes if they contain commas, double quotes, or newlines.
 * Escapes internal double quotes by doubling them.
 * 
 * @param {*} val 
 * @returns {string} The safely escaped CSV cell value.
 */
function escapeCSVField(val) {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

/**
 * [GET] /api/download
 * 
 * @param {*} req 
 * @param {*} res 
 * @returns status code 200 and the csv file
 * @returns status code 500 and the error message
 */
async function downloadData(req, res) {
    try {
        const query = `
            SELECT tasks.*, subjects.name AS subject_name 
            FROM tasks 
            LEFT JOIN subjects ON tasks.subject_id = subjects.id
        `;
        const data = await new Promise((resolve, reject) => {
            db.all(query, [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const headers = ["Task ID", "Subject", "Title", "Due At", "Status", "Priority", "Confidence Score", "Notes"];
        
        const csvRows = [
            headers.join(','),
            ...data.map(task => [
                task.id,
                task.subject_name,
                task.title,
                task.due_at,
                task.status,
                task.priority,
                task.confidence_score,
                task.notes
            ].map(escapeCSVField).join(','))
        ];

        const csvString = csvRows.join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="study_data.csv"');
        return res.status(200).send(csvString);

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to download data" });
    }
}

module.exports = { downloadData };