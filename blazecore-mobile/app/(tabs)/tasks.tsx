import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { FadeInView } from '../../components/Animate';

interface Task {
  id: string;
  name: string;
  phase: string;
  dueDate: string;
  status: 'Pending' | 'Completed';
}

const PHASES = [
  {
    name: 'Foundation Phase',
    icon: 'foundation',
    tasks: [
      'Site Layout (Nishandehi)',
      'Excavation (Khudai)',
      'PCC & Footing',
      'Plinth Beam',
      'Backfilling & Compaction',
    ],
  },
  {
    name: 'Structure Phase',
    icon: 'hospital-box',
    tasks: [
      'Column Casting',
      'Brickwork (Chunai)',
      'Lintel & Chajja',
      'Electrical Conduit (Piping)',
      'Roof Slab Casting (Chhat Dhalai)',
      'Curing (Tarai)',
    ],
  },
  {
    name: 'Finishing Phase',
    icon: 'palette',
    tasks: [
      'Electrical & Plumbing Cutting (Jhirri)',
      'Plastering (Palaster)',
      'Flooring (Farsh/Tiles)',
      'Painting & Finishing',
    ],
  },
];

export default function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [selectedPhase, setSelectedPhase] = useState('Foundation Phase');
  const [dueDate, setDueDate] = useState(new Date().toLocaleDateString());

  const addTask = () => {
    if (!taskName.trim()) {
      Alert.alert('Error', 'Please enter a task name');
      return;
    }

    const newTask: Task = {
      id: Date.now().toString(),
      name: taskName,
      phase: selectedPhase,
      dueDate: dueDate,
      status: 'Pending',
    };

    setTasks([...tasks, newTask]);
    setTaskName('');
    setDueDate(new Date().toLocaleDateString());
    setModalVisible(false);
  };

  const toggleTaskStatus = (id: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === id
          ? { ...task, status: task.status === 'Pending' ? 'Completed' : 'Pending' }
          : task
      )
    );
  };

  const deleteTask = (id: string) => {
    Alert.alert('Delete Task', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: () => setTasks(tasks.filter((task) => task.id !== id)),
        style: 'destructive',
      },
    ]);
  };

  const getPhaseIcon = (phaseName: string) => {
    const phase = PHASES.find((p) => p.name === phaseName);
    return phase?.icon || 'briefcase';
  };

  const TaskItem = ({ task }: { task: Task }) => (
    <View style={styles.taskCard}>
      <View style={styles.taskLeft}>
        <TouchableOpacity onPress={() => toggleTaskStatus(task.id)} style={styles.checkbox}>
          <MaterialCommunityIcons
            name={task.status === 'Completed' ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={24}
            color={task.status === 'Completed' ? Colors.success : Colors.textMuted}
          />
        </TouchableOpacity>
        <View style={styles.taskInfo}>
          <Text
            style={[styles.taskName, task.status === 'Completed' && styles.completedText]}
          >
            {task.name}
          </Text>
          <Text style={styles.taskMeta}>
            {task.phase} • {task.dueDate}
          </Text>
          <View
            style={[
              styles.statusBadge,
              task.status === 'Completed' ? styles.completedBadge : styles.pendingBadge,
            ]}
          >
            <Text style={styles.statusText}>{task.status}</Text>
          </View>
        </View>
      </View>
      <TouchableOpacity onPress={() => deleteTask(task.id)}>
        <MaterialCommunityIcons name="trash-can-outline" size={22} color={Colors.error} />
      </TouchableOpacity>
    </View>
  );

  const phaseGroups = PHASES.map((phase) => ({
    phase: phase.name,
    icon: phase.icon,
    tasks: tasks.filter((t) => t.phase === phase.name),
  }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>STAY ORGANIZED</Text>
          <Text style={styles.title}>Project Tasks</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <MaterialCommunityIcons name="plus" size={26} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={phaseGroups}
        keyExtractor={(item) => item.phase}
        renderItem={({ item, index }) => (
          <FadeInView key={item.phase} delay={index * 80}>
          <View style={styles.phaseSection}>
            <View style={styles.phaseHeader}>
              <MaterialCommunityIcons name={item.icon as any} size={24} color={Colors.accent} />
              <Text style={styles.phaseTitle}>{item.phase}</Text>
              <View style={styles.taskCount}>
                <Text style={styles.taskCountText}>{item.tasks.length}</Text>
              </View>
            </View>
            {item.tasks.length > 0 ? (
              item.tasks.map((task) => <TaskItem key={task.id} task={task} />)
            ) : (
              <Text style={styles.emptyText}>No tasks yet</Text>
            )}
          </View>
          </FadeInView>
        )}
        scrollEnabled={true}
        nestedScrollEnabled={true}
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Task</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={28} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Task name"
              value={taskName}
              onChangeText={setTaskName}
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Select Phase:</Text>
            <ScrollView style={styles.phaseSelector} nestedScrollEnabled={true}>
              {PHASES.map((phase) => (
                <TouchableOpacity
                  key={phase.name}
                  style={[
                    styles.phaseOption,
                    selectedPhase === phase.name && styles.phaseOptionSelected,
                  ]}
                  onPress={() => setSelectedPhase(phase.name)}
                >
                  <Text
                    style={[
                      styles.phaseOptionText,
                      selectedPhase === phase.name && styles.phaseOptionTextSelected,
                    ]}
                  >
                    {phase.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Due Date:</Text>
            <TextInput
              style={styles.dateInput}
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.textMuted}
            />

            <TouchableOpacity style={styles.submitButton} onPress={addTask}>
              <Text style={styles.submitButtonText}>Add Task</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
    backgroundColor: Colors.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.textPrimary,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  addButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  phaseSection: {
    marginTop: 16,
    paddingHorizontal: 12,
  },
  phaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.bgCard,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  phaseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginLeft: 8,
    flex: 1,
  },
  taskCount: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  taskCountText: {
    color: Colors.accentDark,
    fontSize: 12,
    fontWeight: '600',
  },
  taskCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  taskLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    marginRight: 12,
    marginTop: 2,
  },
  taskInfo: {
    flex: 1,
  },
  taskName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
  },
  taskMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  statusBadge: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  pendingBadge: {
    backgroundColor: Colors.warning + '25',
  },
  completedBadge: {
    backgroundColor: Colors.success + '25',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.textMuted,
    paddingVertical: 20,
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44,40,38,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 14,
    backgroundColor: Colors.inputBg,
    color: Colors.textPrimary,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  phaseSelector: {
    marginBottom: 16,
    maxHeight: 120,
  },
  phaseOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  phaseOptionSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  phaseOptionText: {
    fontSize: 13,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  phaseOptionTextSelected: {
    color: '#fff',
  },
  dateInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 20,
    fontSize: 14,
    backgroundColor: Colors.inputBg,
    color: Colors.textPrimary,
  },
  submitButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
