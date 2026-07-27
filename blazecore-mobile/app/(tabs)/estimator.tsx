import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, TouchableOpacity, Text, ActivityIndicator, Animated, Platform } from 'react-native';
import { TextInput } from 'react-native-paper';
import StyledButton from '../components/StyledButton';
import SlideUpModal from '../components/SlideUpModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../constants/theme';
import { downloadPdf } from '../../util/pdf';
import { FadeInView } from '../../components/Animate';

interface MaterialItem {
  quantity?: number;
  total_quantity?: number;
  unit: string;
  rate?: number;
  cost: number;
  breakdown?: Record<string, number>;
}

interface BreakdownData {
  materials: Record<string, any>;
  summary: {
    total_cost: number;
    area_sqft: number;
    cost_per_sqft: number;
  };
  total_material_cost?: number;
  total_estimated_cost?: number;
}

const CostEstimatorScreen = () => {
  const [loading, setLoading] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [dimensions, setDimensions] = useState({
    length: '',
    width: '',
    height: '',
  });
  const [estimationData, setEstimationData] = useState<BreakdownData | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [loadingStage, setLoadingStage] = useState(0);

  const calculateEstimate = async () => {
    const length = parseFloat(dimensions.length);
    const width = parseFloat(dimensions.width);
    const height = parseFloat(dimensions.height);

    if (isNaN(length) || isNaN(width) || isNaN(height)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for all dimensions.');
      return;
    }

    setLoading(true);
    setLoadingStage(1);
    try {
      // Simulate stage 1: Validating inputs (0.5s)
      await new Promise(resolve => setTimeout(resolve, 500));
      setLoadingStage(2);
      
      const response = await fetch('https://blazecore-api.vercel.app/estimate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          length: length,
          width: width,
          height: height,
          construction_type: 'A_Class',
          flooring_type: 'Standard',
          roof_type: 'RCC',
          include_plumbing: true,
          include_electrical: true,
          location: 'Ratlam, Madhya Pradesh',
        }),
      });

      setLoadingStage(3);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Simulate stage 3: Processing results (0.3s)
      await new Promise(resolve => setTimeout(resolve, 300));
      setLoadingStage(4);
      
      setEstimationData(data);
      
      // Trigger fade-in animation
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.error('Error calculating estimate:', error);
      Alert.alert('Error', 'Failed to calculate estimate. Make sure backend is running on https://blazecore-api.vercel.app');
    } finally {
      setLoading(false);
      setLoadingStage(0);
    }
  };

  const saveProject = async () => {
    console.log('🔵 saveProject called');
    if (!projectName.trim()) {
      Alert.alert('Error', 'Please enter a project name');
      return;
    }

    if (!estimationData) {
      Alert.alert('Error', 'Please calculate estimate first');
      return;
    }

    setSaveLoading(true);
    console.log('🟢 Sending save request with data:', {
      user_id: 'default_user',
      project_name: projectName,
      estimated_cost: estimationData.total_material_cost,
    });

    try {
      const response = await fetch('https://blazecore-api.vercel.app/save_project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'default_user',
          project_name: projectName,
          estimated_cost: estimationData.total_material_cost,
          estimate_parameters: {
            length: parseFloat(dimensions.length),
            width: parseFloat(dimensions.width),
            height: parseFloat(dimensions.height),
          },
        }),
      });

      console.log('🟡 Response status:', response.status);
      const data = await response.json();
      console.log('🟣 Response data:', data);

      if (data.success) {
        Alert.alert('Success', 'Project saved successfully!');
        setProjectName('');
        setShowSaveModal(false);
      } else {
        Alert.alert('Error', data.message || 'Failed to save project');
      }
    } catch (error) {
      console.error('🔴 Error saving project:', error);
      Alert.alert('Error', `Failed to save project: ${error}`);
    } finally {
      setSaveLoading(false);
    }
  };

  const downloadPDF = async () => {
    console.log('🔵 downloadPDF called');
    if (!estimationData) {
      Alert.alert('Error', 'Please calculate estimate first');
      return;
    }

    try {
      const totalCost = estimationData.total_material_cost || estimationData.summary?.total_cost || 0;
      const projectTitle = projectName?.trim() || 'Project Estimate';
      const safeName = projectTitle.replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'Project_Estimate';

      console.log('📋 PDF Data - Project:', projectTitle, 'Cost:', totalCost);

      await downloadPdf(
        'https://blazecore-api.vercel.app/generate_pdf',
        {
          project_name: projectTitle,
          dimensions: dimensions,
          materials: estimationData.materials || {},
          total_cost: totalCost,
          summary: estimationData.summary || {},
        },
        `${safeName}_Estimate.pdf`
      );

      Alert.alert('Success', 'PDF downloaded successfully!');
      if (Platform.OS === 'web') {
        window.alert('PDF downloaded successfully!');
      }
    } catch (error) {
      console.error('🔴 Error generating PDF:', error);
      Alert.alert('Error', `Failed to generate PDF: ${String(error)}`);
      if (Platform.OS === 'web') {
        window.alert(`Failed to generate PDF: ${String(error)}`);
      }
    }
  };

  const estimateInsurance = async () => {
    console.log('🔵 estimateInsurance called');
    
    if (!estimationData) {
      Alert.alert('Error', 'Please calculate estimate first');
      return;
    }

    const totalCost = estimationData.total_material_cost || estimationData.summary?.total_cost || 0;
    console.log('💰 Total cost for insurance:', totalCost);
    
    if (totalCost <= 0) {
      Alert.alert('Error', 'Invalid total cost. Please recalculate estimate.');
      return;
    }

    try {
      console.log('🟡 Insurance API - Sending request with cost:', totalCost);
      
      const response = await fetch('https://blazecore-api.vercel.app/insurance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          total_cost: totalCost,
        }),
      });

      console.log('📡 Insurance Response status:', response.status);

      if (!response.ok) {
        console.error('🔴 Insurance API error status:', response.status);
        Alert.alert('Error', 'Failed to calculate insurance');
        return;
      }

      const data = await response.json();
      console.log('🟢 Insurance premium calculated:', data.min_premium_formatted, '-', data.max_premium_formatted);

      const costFormatted = totalCost.toLocaleString('en-IN', { maximumFractionDigits: 0 });
      const messageText = `Total Project Cost: ₹${costFormatted}\n\nEstimated Insurance Premium Range:\n\n${data.min_premium_formatted} - ${data.max_premium_formatted}\n\n(${data.percentage_min}% - ${data.percentage_max}% of total project cost)`;
      
      Alert.alert(
        'Site Insurance Estimator',
        messageText,
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error) {
      console.error('🔴 Insurance calculation error:', error);
      Alert.alert('Error', `Failed: ${String(error)}`);
    }
  };

  const getMaterialColor = (materialName: string) => {
    const colorMap: { [key: string]: string } = {
      'Brick': '#8B7355',      // Brown
      'Cement': '#A9A9A9',     // Silver
      'Sand': '#D2B48C',       // Tan
      'Rebar (Sariyaa)': '#696969', // Dark grey/steel
      'Aggregate (Gitti)': '#808080', // Grey
    };
    return colorMap[materialName] || '#888';
  };

  const renderEstimationBreakdown = () => {
    if (!estimationData) return null;

    const { materials } = estimationData;
    const materialsList = [
      { name: 'Brick', hindi: 'ईंट', icon: 'square-outline' },
      { name: 'Cement', hindi: 'सीमेंट', icon: 'package-variant' },
      { name: 'Sand', hindi: 'बालू', icon: 'beach' },
      { name: 'Rebar (Sariyaa)', hindi: 'स्टील (रीबार)', icon: 'hammer-wrench' },
      { name: 'Aggregate (Gitti)', hindi: 'एग्रीगेट', icon: 'grain' },
    ];

    const totalCost = estimationData.total_material_cost || 0;

    return (
      <View style={styles.breakdownContainer}>
        <View style={styles.breakdownHeader}>
          <Text style={styles.breakdownTitle}>Cost Breakdown</Text>
          <MaterialCommunityIcons name="calculator" size={24} color={Colors.textMuted} />
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Floor Area:</Text>
            <Text style={styles.summaryValue}>{estimationData.summary?.area_sqft} sq. ft.</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Cost per sq. ft:</Text>
            <Text style={styles.summaryValue}>₹{estimationData.summary?.cost_per_sqft}</Text>
          </View>
        </View>

        {/* Materials Table Header */}
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Material</Text>
          <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Qty</Text>
          <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>Rate</Text>
          <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Cost</Text>
        </View>

        {/* Materials List with Visualization */}
        <View style={styles.materialsGrid}>
          {materialsList.map((item) => {
            const data = materials?.[item.name];
            if (!data) return null;
            
            const costPercentage = (data.cost / totalCost) * 100;
            const materialColor = getMaterialColor(item.name);
            
            return (
              <View key={item.name} style={styles.materialCardEnhanced}>
                {/* Color indicator bar */}
                <View style={[styles.materialColorBar, { backgroundColor: materialColor }]} />
                
                {/* Material header */}
                <View style={styles.materialHeader}>
                  <View style={[styles.materialIconContainer, { backgroundColor: materialColor + '20' }]}>
                    <MaterialCommunityIcons name={item.icon as any} size={20} color={materialColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.materialName}>{item.name}</Text>
                    <Text style={styles.materialHindi}>{item.hindi}</Text>
                  </View>
                  <Text style={[styles.materialCost, { color: materialColor }]}>
                    ₹{data.cost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </Text>
                </View>
                
                {/* Progress bar showing cost distribution */}
                <View style={styles.progressBarContainer}>
                  <View style={styles.progressBarBackground}>
                    <View 
                      style={[
                        styles.progressBarFill, 
                        { width: `${costPercentage}%`, backgroundColor: materialColor }
                      ]} 
                    />
                  </View>
                  <Text style={styles.progressPercentage}>{costPercentage.toFixed(1)}%</Text>
                </View>
                
                {/* Material details */}
                <View style={styles.materialDetails}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Qty</Text>
                    <Text style={styles.detailValue}>{data.quantity}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Rate/Unit</Text>
                    <Text style={styles.detailValue}>₹{data.rate}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Total Cost Card */}
        <LinearGradient
          colors={[Colors.accent, Colors.accentDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalCostCard}
        >
          <View style={styles.totalIconChip}>
            <MaterialCommunityIcons name="cash-multiple" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.totalLabel}>TOTAL ESTIMATED COST</Text>
          <Text style={styles.totalAmount}>
            ₹{totalCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>
        </LinearGradient>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <FadeInView distance={8}>
        <View style={styles.headerSection}>
          <Text style={styles.headerEyebrow}>SMART ESTIMATION</Text>
          <View style={styles.headerTitleContainer}>
            <View style={styles.headerIconChip}>
              <MaterialCommunityIcons name="calculator-variant" size={24} color={Colors.accent} />
            </View>
            <Text style={styles.headerTitle}>Cost Calculator</Text>
          </View>
          <Text style={styles.headerSubtitle}>
            Enter your building dimensions to get an instant cost estimate
          </Text>
        </View>
        </FadeInView>

        {/* Input Section */}
        <FadeInView delay={120}>
        <View style={styles.inputSection}>
          <View style={styles.dimensionsCard}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="ruler" size={20} color={Colors.accent} />
              <Text style={styles.cardTitle}>Building Dimensions</Text>
            </View>

            <View style={styles.inputRow}>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Length</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    value={dimensions.length}
                    onChangeText={(text: string) => setDimensions({ ...dimensions, length: text })}
                    keyboardType="decimal-pad"
                    mode="flat"
                    style={styles.input}
                    placeholder="0.00"
                  />
                  <Text style={styles.unit}>m</Text>
                </View>
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Width</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    value={dimensions.width}
                    onChangeText={(text: string) => setDimensions({ ...dimensions, width: text })}
                    keyboardType="decimal-pad"
                    mode="flat"
                    style={styles.input}
                    placeholder="0.00"
                  />
                  <Text style={styles.unit}>m</Text>
                </View>
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Height</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    value={dimensions.height}
                    onChangeText={(text: string) => setDimensions({ ...dimensions, height: text })}
                    keyboardType="decimal-pad"
                    mode="flat"
                    style={styles.input}
                    placeholder="0.00"
                  />
                  <Text style={styles.unit}>m</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Calculate Button */}
          <StyledButton
            onPress={calculateEstimate}
            loading={loading}
            disabled={loading}
            style={styles.calculateButton}
            contentStyle={styles.buttonContent}
          >
            {loading ? 'Calculating...' : 'Calculate Estimate'}
          </StyledButton>

          {/* Action Buttons (visible after calculation) */}
          {estimationData && (
            <View style={styles.actionButtonsContainer}>
              <StyledButton style={[styles.actionButton, styles.saveBtnStyle]} onPress={() => setShowSaveModal(true)}>
                <MaterialCommunityIcons name="content-save" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Save Project</Text>
              </StyledButton>

              <StyledButton style={[styles.actionButton, styles.pdfBtnStyle]} onPress={downloadPDF}>
                <MaterialCommunityIcons name="file-pdf-box" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Download PDF</Text>
              </StyledButton>

              <StyledButton style={[styles.actionButton, styles.insuranceBtnStyle]} onPress={estimateInsurance}>
                <MaterialCommunityIcons name="shield-check" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Insurance</Text>
              </StyledButton>
            </View>
          )}
        </View>
        </FadeInView>

        {/* Loading State with Progress Indicator */}
        {loading && (
          <View style={styles.loaderContainer}>
            <View style={styles.progressStagesContainer}>
              <View style={[styles.progressStage, loadingStage >= 1 && styles.activeStage]}>
                <MaterialCommunityIcons 
                  name={loadingStage > 1 ? 'check' : 'check-circle-outline'} 
                  size={20} 
                  color={loadingStage >= 1 ? Colors.success : Colors.textMuted} 
                />
                <Text style={[styles.stageText, loadingStage >= 1 && styles.activeStageText]}>Validating</Text>
              </View>
              
              <View style={styles.progressLine}>
                <View style={[styles.progressFill, { width: `${Math.min((loadingStage - 1) * 33, 100)}%` }]} />
              </View>
              
              <View style={[styles.progressStage, loadingStage >= 2 && styles.activeStage]}>
                <MaterialCommunityIcons 
                  name={loadingStage > 2 ? 'check' : 'cloud-download-outline'} 
                  size={20} 
                  color={loadingStage >= 2 ? Colors.success : Colors.textMuted} 
                />
                <Text style={[styles.stageText, loadingStage >= 2 && styles.activeStageText]}>Calculating</Text>
              </View>
              
              <View style={styles.progressLine}>
                <View style={[styles.progressFill, { width: `${Math.min((loadingStage - 2) * 50, 100)}%` }]} />
              </View>
              
              <View style={[styles.progressStage, loadingStage >= 3 && styles.activeStage]}>
                <MaterialCommunityIcons 
                  name={loadingStage > 3 ? 'check' : 'chart-box-outline'} 
                  size={20} 
                  color={loadingStage >= 3 ? Colors.success : Colors.textMuted} 
                />
                <Text style={[styles.stageText, loadingStage >= 3 && styles.activeStageText]}>Processing</Text>
              </View>
            </View>
            
            <ActivityIndicator size="large" color={Colors.accent} style={styles.mainLoader} />
            <Text style={styles.loaderText}>Analyzing your project...</Text>
          </View>
        )}

        {/* Skeleton Loader - Shows while animating */}
        {!loading && estimationData && (
          <Animated.View style={{ opacity: fadeAnim }}>
            {renderEstimationBreakdown()}
          </Animated.View>
        )}
      </ScrollView>

      {/* Save Project Modal (Slide-up) */}
      <SlideUpModal visible={showSaveModal} onDismiss={() => setShowSaveModal(false)}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Save Project</Text>
          <TouchableOpacity onPress={() => setShowSaveModal(false)}>
            <MaterialCommunityIcons name="close" size={24} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.modalLabel}>Project Name</Text>
        <TextInput
          style={styles.modalInput}
          placeholder="Enter project name"
          placeholderTextColor={Colors.textMuted}
          value={projectName}
          onChangeText={setProjectName}
        />

        <StyledButton onPress={saveProject} loading={saveLoading} disabled={saveLoading} style={styles.modalButton}>
          {saveLoading ? 'Saving...' : 'Save Project'}
        </StyledButton>
      </SlideUpModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
    backgroundColor: Colors.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  headerIconChip: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.accentLight + '40',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  inputSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    gap: 16,
  },
  dimensionsCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowMd,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  inputWrapper: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    color: Colors.textSecondary,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: 10,
    paddingRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: Colors.textPrimary,
    fontSize: 14,
    backgroundColor: 'transparent',
  },
  unit: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
    marginRight: 6,
  },
  calculateButton: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  buttonContent: {
    height: 48,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  loaderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  breakdownContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 20,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  breakdownTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  summaryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.bgSecondary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tableHeaderCell: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 12,
  },
  materialsGrid: {
    gap: 8,
  },
  materialName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  materialHindi: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  totalCostCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginTop: 16,
    overflow: 'hidden',
    shadowColor: 'rgba(160, 120, 80, 0.35)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
  totalIconChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  totalAmount: {
    fontSize: 38,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  saveBtnStyle: {
    backgroundColor: Colors.success,
  },
  pdfBtnStyle: {
    backgroundColor: Colors.info,
  },
  insuranceBtnStyle: {
    backgroundColor: Colors.warning,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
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
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.inputBg,
    color: Colors.textPrimary,
    fontSize: 14,
    marginBottom: 20,
  },
  modalButton: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    marginTop: 10,
  },
  progressStagesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  progressStage: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  activeStage: {
    opacity: 1,
  },
  stageText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  activeStageText: {
    color: Colors.success,
    fontWeight: '600',
  },
  progressLine: {
    flex: 0.8,
    height: 2,
    backgroundColor: Colors.border,
    borderRadius: 1,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: 1,
  },
  mainLoader: {
    marginVertical: 20,
  },
  materialCardEnhanced: {
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  materialColorBar: {
    height: 4,
    width: '100%',
  },
  materialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  materialIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  materialCost: {
    fontSize: 14,
    fontWeight: '700',
    minWidth: 80,
    textAlign: 'right',
  },
  progressBarContainer: {
    paddingHorizontal: 12,
    marginVertical: 10,
    gap: 6,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: Colors.bgTertiary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressPercentage: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
    textAlign: 'right',
  },
  materialDetails: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  detailDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
});

export default CostEstimatorScreen;