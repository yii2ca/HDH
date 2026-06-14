const express = require('express');
const cors = require('cors');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Endpoint for FCFS
app.post('/fcfs', (req, res) => {
    const { processes } = req.body;
    if (!processes) {
        return res.status(400).send('Processes are required');
    }
    const result = fcfs(processes);
    res.json(result);
});

// Endpoint for Round Robin
app.post('/rr', (req, res) => {
    const { processes, quantum } = req.body;
    if (!processes || quantum === undefined) {
        return res.status(400).send('Processes and quantum are required');
    }
    const result = roundRobin(processes, quantum);
    res.json(result);
});

// Endpoint for Banker's Algorithm
app.post('/banker', (req, res) => {
    const { processes, available, max, allocation } = req.body;
    if (!processes || !available || !max || !allocation) {
        return res.status(400).send('All parameters for Banker\'s algorithm are required');
    }
    const result = banker(processes, available, max, allocation);
    res.json(result);
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});

// FCFS Algorithm
function fcfs(processes) {
    let currentTime = 0;
    let waitingTime = 0;
    const ganttChart = [];
    processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
    processes.forEach(p => {
        if (currentTime < p.arrivalTime) {
            currentTime = p.arrivalTime;
        }
        ganttChart.push({ process: p.name, start: currentTime, end: currentTime + p.burstTime });
        waitingTime += currentTime - p.arrivalTime;
        currentTime += p.burstTime;
    });
    return {
        ganttChart,
        averageWaitingTime: waitingTime / processes.length
    };
}

// Round Robin Algorithm
function roundRobin(processes, quantum) {
    let currentTime = 0;
    const remainingTime = processes.map(p => p.burstTime);
    const ganttChart = [];
    const queue = [];
    let completed = 0;
    const n = processes.length;
    const waitingTime = new Array(n).fill(0);
    const arrivalTime = processes.map(p=>p.arrivalTime);

    let processIndex = 0;
    while(completed < n){
        while(processIndex < n && processes[processIndex].arrivalTime <= currentTime){
            queue.push(processIndex);
            processIndex++;
        }

        if(queue.length === 0){
            if(processIndex < n){
                currentTime = processes[processIndex].arrivalTime;
            } else {
                break;
            }
            continue;
        }

        const currentProcessIndex = queue.shift();
        const executeTime = Math.min(remainingTime[currentProcessIndex], quantum);
        
        ganttChart.push({ process: processes[currentProcessIndex].name, start: currentTime, end: currentTime + executeTime });
        
        waitingTime[currentProcessIndex] += currentTime - arrivalTime[currentProcessIndex];
        
        currentTime += executeTime;
        remainingTime[currentProcessIndex] -= executeTime;

        while(processIndex < n && processes[processIndex].arrivalTime <= currentTime){
            queue.push(processIndex);
            processIndex++;
        }

        if (remainingTime[currentProcessIndex] > 0) {
            queue.push(currentProcessIndex);
        } else {
            completed++;
        }
        
        if(queue.length === 0 && completed < n){
             if(processIndex < n){
                currentTime = processes[processIndex].arrivalTime;
            }
        }
    }

    return {
        ganttChart,
        averageWaitingTime: waitingTime.reduce((a, b) => a + b, 0) / n
    };
}


// Banker's Algorithm
function banker(processes, available, max, allocation) {
    const n = processes.length;
    const m = available.length;
    const need = Array.from({ length: n }, (_, i) =>
        Array.from({ length: m }, (_, j) => max[i][j] - allocation[i][j])
    );
    const finish = new Array(n).fill(false);
    const safeSequence = [];
    let work = [...available];
    let count = 0;

    while (count < n) {
        let found = false;
        for (let i = 0; i < n; i++) {
            if (!finish[i]) {
                let j;
                for (j = 0; j < m; j++) {
                    if (need[i][j] > work[j]) {
                        break;
                    }
                }
                if (j === m) {
                    for (let k = 0; k < m; k++) {
                        work[k] += allocation[i][k];
                    }
                    safeSequence.push(processes[i].name);
                    finish[i] = true;
                    found = true;
                    count++;
                }
            }
        }
        if (!found) {
            return { safe: false, safeSequence: [] };
        }
    }
    return { safe: true, safeSequence };
}
