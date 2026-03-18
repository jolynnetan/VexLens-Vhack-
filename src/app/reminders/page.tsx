'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Reminder = {
  id: string;
  title: string;
  date: string;
  status: 'pending' | 'completed';
};

export default function RemindersPage() {
  const router = useRouter();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newReminder, setNewReminder] = useState({ title: '', date: '' });

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('userReminders') || '[]');
    setReminders(saved);
  }, []);

  const saveToStorage = (list: Reminder[]) => {
    localStorage.setItem('userReminders', JSON.stringify(list));
    setReminders(list);
  };

  const toggleStatus = (id: string) => {
    const updated = reminders.map(r => 
      r.id === id ? { ...r, status: r.status === 'pending' ? 'completed' : 'pending' } : r
    );
    saveToStorage(updated);
  };

  const deleteReminder = (id: string) => {
    const updated = reminders.filter(r => r.id !== id);
    saveToStorage(updated);
  };

  const handleAddReminder = () => {
    if (!newReminder.title || !newReminder.date) return;
    
    const reminder: Reminder = {
      id: Math.random().toString(36).substr(2, 9),
      title: newReminder.title,
      date: newReminder.date,
      status: 'pending'
    };

    saveToStorage([reminder, ...reminders]);
    setNewReminder({ title: '', date: '' });
    setIsDialogOpen(false);
  };

  return (
    <main className="min-h-screen bg-white p-6 flex flex-col">
      <header className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
          <ChevronLeft className="w-6 h-6" />
          <span>Back</span>
        </Button>
        <h1 className="font-headline text-2xl font-bold text-primary">Reminders</h1>
        <div className="w-12" />
      </header>

      <div className="flex-1 space-y-4 pb-12 max-w-md mx-auto w-full">
        <div className="flex justify-between items-center mb-6">
          <p className="font-body text-muted-foreground text-sm uppercase tracking-widest font-bold">Upcoming Deadlines</p>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="rounded-full gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl border-none shadow-2xl">
              <DialogHeader>
                <DialogTitle className="font-headline text-2xl text-primary">New Reminder</DialogTitle>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="title" className="font-body font-bold text-[10px] uppercase tracking-widest text-muted-foreground">Title</Label>
                  <Input 
                    id="title" 
                    placeholder="e.g. Tax Payment" 
                    className="h-12 rounded-xl border-primary/10 bg-slate-50 focus-visible:ring-primary"
                    value={newReminder.title}
                    onChange={(e) => setNewReminder({...newReminder, title: e.target.value})}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="date" className="font-body font-bold text-[10px] uppercase tracking-widest text-muted-foreground">Due Date</Label>
                  <Input 
                    id="date" 
                    type="date" 
                    className="h-12 rounded-xl border-primary/10 bg-slate-50 focus-visible:ring-primary"
                    value={newReminder.date}
                    onChange={(e) => setNewReminder({...newReminder, date: e.target.value})}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddReminder} className="w-full h-14 rounded-2xl font-headline text-xl shadow-lg">
                  Save Reminder
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {reminders.map((reminder) => (
            <Card key={reminder.id} className={`p-4 rounded-3xl border-2 transition-all ${reminder.status === 'completed' ? 'opacity-50 bg-muted/30 border-transparent shadow-none' : 'bg-white shadow-md border-primary/5 hover:border-primary/20'}`}>
              <div className="flex items-start gap-4">
                <button 
                  onClick={() => toggleStatus(reminder.id)}
                  className={`mt-1 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all ${reminder.status === 'completed' ? 'bg-green-500 border-green-500 text-white' : 'border-slate-200 hover:border-primary'}`}
                >
                  {reminder.status === 'completed' && <CheckCircle2 className="w-5 h-5" />}
                </button>
                
                <div className="flex-1">
                  <h3 className={`font-headline text-lg leading-tight ${reminder.status === 'completed' ? 'line-through text-muted-foreground' : 'text-slate-800'}`}>
                    {reminder.title}
                  </h3>
                  <div className="flex items-center gap-2 text-slate-400 mt-1">
                    <CalendarIcon className="w-3 h-3" />
                    <span className="text-xs font-body font-bold">{reminder.date}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  {reminder.status === 'pending' ? (
                    <Badge variant="outline" className="text-[9px] bg-amber-50 text-amber-600 border-amber-200 px-2 py-0.5 rounded-full font-bold">
                      <Clock className="w-2.5 h-2.5 mr-1" /> URGENT
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] bg-green-50 text-green-600 border-green-200 px-2 py-0.5 rounded-full font-bold">
                      DONE
                    </Badge>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => deleteReminder(reminder.id)} className="text-slate-300 hover:text-destructive h-8 w-8 rounded-full">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {reminders.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center py-20 opacity-20">
            <CalendarIcon className="w-20 h-20 mb-4" />
            <p className="font-headline text-2xl">No reminders set</p>
            <p className="font-body text-sm mt-2">Tap "Add" to create one.</p>
          </div>
        )}
      </div>
    </main>
  );
}
