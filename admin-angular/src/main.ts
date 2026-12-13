
import { bootstrapApplication } from '@angular/platform-browser';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, provideHttpClient } from '@angular/common/http';

@Component({
 selector:'app-root', standalone:true, imports:[CommonModule],
 template:`
 <header><b>StudySync <small>ADMIN</small></b><a href="http://localhost:5173">← Student planner</a></header>
 <main><p class="eyebrow">OVERVIEW</p><h1>Admin dashboard</h1><p class="sub">Monitor study activity across subjects and tasks.</p>
 <div class="cards"><div><small>Subjects</small><strong>{{summary.subjects}}</strong></div><div><small>Total tasks</small><strong>{{summary.tasks}}</strong></div><div><small>Completed</small><strong>{{summary.completed}}</strong></div><div><small>Pending</small><strong>{{summary.pending}}</strong></div></div>
 <section><div class="heading"><div><p class="eyebrow">TASK STATUS</p><h2>Workload distribution</h2></div><button (click)="load()">Refresh data ↻</button></div>
 <div class="barrow"><span>Completed</span><div class="bar"><i class="green" [style.width.%]="percent(summary.completed)"></i></div><b>{{summary.completed}}</b></div>
 <div class="barrow"><span>In progress</span><div class="bar"><i class="purple" [style.width.%]="percent(summary.inProgress)"></i></div><b>{{summary.inProgress}}</b></div>
 <div class="barrow"><span>Pending</span><div class="bar"><i class="orange" [style.width.%]="percent(summary.pending)"></i></div><b>{{summary.pending}}</b></div>
 <p class="hint">{{error || 'Live data from Node.js + Express + MongoDB.'}}</p></section></main>`
})
class AppComponent implements OnInit {
 summary:any={subjects:0,tasks:0,completed:0,pending:0,inProgress:0}; error='';
 constructor(private http:HttpClient){}
 ngOnInit(){this.load()}
 load(){this.http.get<any>('http://localhost:5000/api/admin/summary').subscribe({next:d=>{this.summary=d;this.error=''},error:()=>this.error='Cannot reach backend. Start MongoDB and the Node API first.'})}
 percent(n:number){return this.summary.tasks?n/this.summary.tasks*100:0}
}
bootstrapApplication(AppComponent,{providers:[provideHttpClient()]}).catch(console.error);
