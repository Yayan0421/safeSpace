// Inside student-parent.html script
const incidents = [
    { name: "Anonymous Student A", grade: "10-Alpha", type: "Bullying", desc: "Verbal harassment in the cafeteria.", date: "2026-02-10" },
    { name: "Anonymous Student B", grade: "12-Gamma", type: "Digital Misuse", desc: "Spreading rumors via social media.", date: "2026-02-10" },
    { name: "Anonymous Student C", grade: "9-Delta", type: "Language", desc: "Inappropriate comments in the hallway.", date: "2026-02-09" }
];

const tableBody = document.getElementById('incident-table-body');

incidents.forEach(data => {
    // This creates CSS classes: 'bullying', 'language', or 'misuse'
    let typeClass = data.type.toLowerCase().replace(" ", ""); 
    if(typeClass === "digitalmisuse") typeClass = "misuse";

    const row = `<tr>
        <td><strong>${data.name}</strong></td>
        <td>${data.grade}</td>
        <td><span class="badge ${typeClass}">${data.type}</span></td>
        <td>${data.desc}</td>
        <td>${data.date}</td>
    </tr>`;
    tableBody.innerHTML += row;
});