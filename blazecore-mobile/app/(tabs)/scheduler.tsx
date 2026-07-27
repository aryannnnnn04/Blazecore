import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  TextInput,
  Text,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { FadeInView } from '../../components/Animate';

const initialTasks = [
  { id: '1', name: 'Site Layout (Nishandehi)', completed: false, date: '2025-11-21' },
  { id: '2', name: 'Excavation (Khudai)', completed: false, date: '2025-11-22' },
  { id: '3', name: 'PCC & Footing', completed: false, date: '2025-11-23' },
  { id: '4', name: 'Plinth Beam', completed: false, date: '2025-11-24' },
  { id: '5', name: 'Backfilling & Compaction', completed: false, date: '2025-11-25' },
  { id: '6', name: 'Column Casting', completed: false, date: '2025-11-26' },
  { id: '7', name: 'Brickwork (Chunai)', completed: false, date: '2025-11-27' },
  { id: '8', name: 'Lintel & Chajja', completed: false, date: '2025-11-28' },
  { id: '9', name: 'Electrical Conduit (Piping)', completed: false, date: '2025-11-29' },
  { id: '10', name: 'Roof Slab Casting (Chhat Dhalai)', completed: false, date: '2025-11-30' },
  { id: '11', name: 'Curing (Tarai)', completed: false, date: '2025-12-01' },
  { id: '12', name: 'Electrical & Plumbing Cutting (Jhirri)', completed: false, date: '2025-12-15' },
  { id: '13', name: 'Plastering (Palaster)', completed: false, date: '2025-12-16' },
  { id: '14', name: 'Flooring (Farsh/Tiles)', completed: false, date: '2025-12-20' },
  { id: '15', name: 'Painting & Finishing', completed: false, date: '2025-12-22' },
];

export default function SchedulerScreen() {
  const [tasks, setTasks] = useState(initialTasks);
  const [newTaskName, setNewTaskName] = useState('');

  const toggleComplete = (id: string) => {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)));
  };

  const completedTasks = tasks.filter((task) => task.completed).length;
  const totalTasks = tasks.length;
  const progress = totalTasks > 0 ? completedTasks / totalTasks : 0;

  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [progress, progressAnim]);

  const handleDeleteTask = (id: string) => {
    Alert.alert('Delete Task', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: () => setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id)),
        style: 'destructive',
      },
    ]);
  };

  const addTask = () => {
    if (newTaskName.trim() === '') {
      Alert.alert('Invalid Name', 'Task name cannot be empty.');
      return;
    }
    const newTask = {
      id: `${Date.now()}-${Math.random()}`,
      name: newTaskName,
      completed: false,
      date: new Date().toISOString().split('T')[0],
    };
    setTasks([...tasks, newTask]);
    setNewTaskName('');
  };

  const renderTask = ({ item, index }: { item: (typeof initialTasks)[0]; index: number }) => (
    <FadeInView delay={Math.min(index, 8) * 50} distance={10}>
    <View style={styles.taskContainer}>
      <View style={styles.task}>
        <TouchableOpacity
          onPress={() => toggleComplete(item.id)}
          style={[styles.checkboxBase, item.completed && styles.checkboxChecked]}
        >
          {item.completed && (
            <MaterialCommunityIcons name="check" color="#fff" size={18} />
          )}
        </TouchableOpacity>
        <View style={styles.taskTextContainer}>
          <Text style={[styles.taskText, item.completed && styles.completedTaskText]}>
            {item.name}
          </Text>
          <Text style={styles.dateText}>{item.date}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => handleDeleteTask(item.id)} style={styles.deleteButton}>
        <MaterialCommunityIcons name="trash-can-outline" color={Colors.error} size={24} />
      </TouchableOpacity>
    </View>
    </FadeInView>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>PLAN AHEAD</Text>
        <Text style={styles.headerTitle}>Project Schedule</Text>
        <Text style={styles.headerSubtitle}>Track your daily construction tasks</Text>
      </View>

      <View style={styles.addTaskContainer}>
        <TextInput
          style={styles.input}
          placeholder="Enter new task name"
          placeholderTextColor={Colors.textMuted}
          value={newTaskName}
          onChangeText={setNewTaskName}
        />
        <TouchableOpacity onPress={addTask} style={styles.button}>
          <Text style={styles.buttonText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressContainer}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontWeight: '600', color: Colors.textPrimary }}>Progress</Text>
          <Text style={{ fontWeight: '600', color: Colors.textPrimary }}>
            {`${Math.round(progress * 100)}%`}
          </Text>
        </View>
        <View style={styles.progressBarBackground}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </View>

      <FlatList
        data={tasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id}
        scrollEnabled={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 52,
    backgroundColor: Colors.bg,
  },
  header: {
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  addTaskContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginRight: 12,
    backgroundColor: Colors.inputBg,
    color: Colors.textPrimary,
  },
  progressContainer: {
    marginBottom: 24,
    backgroundColor: Colors.bgCard,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressBarBackground: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: Colors.bgTertiary,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  taskContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.bgCard,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 3,
    elevation: 2,
  },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  taskTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  taskText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  completedTaskText: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
    opacity: 0.7,
  },
  dateText: {
    fontSize: 12,
    marginTop: 4,
    color: Colors.textSecondary,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  deleteButton: {
    marginLeft: 12,
  },
  checkboxBase: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
});
