import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../widgets/common/common_widgets.dart';
import '../../services/records_service.dart';

class AddRecordScreen extends StatefulWidget {
  const AddRecordScreen({super.key});

  @override
  State<AddRecordScreen> createState() => _AddRecordScreenState();
}

class _AddRecordScreenState extends State<AddRecordScreen> {
  int _step = 0;
  String? _selectedCategory;
  bool _isProcessingOCR = false;
  
  final _titleCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();

  final List<Map<String, dynamic>> _categories = [
    {'title': 'Prescription', 'icon': Icons.medication_rounded, 'color': AppColors.primary},
    {'title': 'Lab Report', 'icon': Icons.science_rounded, 'color': AppColors.secondary},
    {'title': 'Medical Scan', 'icon': Icons.image_search_rounded, 'color': Colors.amber.shade600},
    {'title': 'Dr. Visit', 'icon': Icons.medical_services_rounded, 'color': Colors.blue.shade600},
    {'title': 'Vaccination', 'icon': Icons.vaccines_rounded, 'color': AppColors.successGreen},
    {'title': 'Insurance', 'icon': Icons.health_and_safety_rounded, 'color': Colors.purple.shade400},
    {'title': 'Emergency', 'icon': Icons.warning_rounded, 'color': AppColors.errorRed},
  ];

  void _selectCategory(String cat) async {
    setState(() {
      _selectedCategory = cat;
    });
    
    // Auto trigger image picker for specific types
    if (['Prescription', 'Lab Report', 'Medical Scan'].contains(cat)) {
       final img = await ImagePicker().pickImage(source: ImageSource.gallery);
       if (img != null) {
          setState(() {
            _step = 1;
            _isProcessingOCR = true;
          });
          
          try {
             final bytes = await img.readAsBytes();
             final response = await RecordsService().uploadImage(bytes, img.name);
             final extracted = response?['extracted_data'];
             
             setState(() {
                _isProcessingOCR = false;
                if (extracted != null) {
                   if (cat == 'Prescription') {
                      _titleCtrl.text = "Prescription - ${extracted['visit_date'] ?? ''}";
                      final meds = extracted['medicines'] as List<dynamic>?;
                      final medsText = meds?.map((e) => e['name']?.toString() ?? '').join(', ') ?? '';
                      _notesCtrl.text = "Doctor: ${extracted['doctor_name']}\nMedicines: $medsText\n${extracted['diagnosis'] ?? ''}";
                   } else if (cat == 'Lab Report') {
                      _titleCtrl.text = "Lab Report - ${extracted['hospital_name'] ?? ''}";
                      final labs = extracted['lab_results'] as List<dynamic>?;
                      _notesCtrl.text = "Result: ${labs?.isNotEmpty == true ? labs![0]['result'] : 'Unknown'}";
                   } else {
                      _titleCtrl.text = "Scan Image";
                   }
                } else {
                   _titleCtrl.text = 'New $cat';
                }
             });
          } catch(e) {
             setState(() {
                _isProcessingOCR = false;
                _titleCtrl.text = 'Failed OCR Extraction';
             });
          }
       } else {
         // cancelled picker
         setState(() => _selectedCategory = null);
       }
    } else {
       setState(() => _step = 1);
    }
  }

  Future<void> _submit() async {
    setState(() => _isProcessingOCR = true);
    try {
      await RecordsService().addRecord({
        'title': _titleCtrl.text.isNotEmpty ? _titleCtrl.text : 'New $_selectedCategory',
        'type': _selectedCategory,
        'description': _notesCtrl.text,
        'status': 'Active',
      });
      if (mounted) {
        Navigator.pop(context, true); // Pop true to signal refresh
      }
    } catch (e) {
       debugPrint('Error adding record: $e');
    } finally {
      if (mounted) setState(() => _isProcessingOCR = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_step == 0 ? 'Add Record' : 'Details'),
      ),
      body: _step == 0 ? _buildCategories() : _buildForm(),
    );
  }

  Widget _buildCategories() {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Choose Record Type', style: AppTypography.displayMd),
          const SizedBox(height: 8),
          Text('Select a category to securely organize and tag your file.', 
            style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant)),
          const SizedBox(height: 24),
          Expanded(
            child: GridView.builder(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                 crossAxisCount: 2,
                 crossAxisSpacing: 16,
                 mainAxisSpacing: 16,
                 childAspectRatio: 1.2
              ),
              itemCount: _categories.length,
              itemBuilder: (ctx, i) {
                final cat = _categories[i];
                return GestureDetector(
                  onTap: () => _selectCategory(cat['title']),
                  child: Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(16)
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(cat['icon'], size: 36, color: cat['color']),
                        const SizedBox(height: 12),
                        Text(cat['title'], style: AppTypography.titleMd),
                      ],
                    ),
                  ),
                );
              },
            ),
          )
        ],
      ),
    );
  }

  Widget _buildForm() {
    if (_isProcessingOCR) {
        return Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
               const CircularProgressIndicator(),
               const SizedBox(height: 24),
               Text('Smart Extracting via AI OCR...', style: AppTypography.titleMd),
            ],
          )
        );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
               color: AppColors.primary.withOpacity(0.1),
               borderRadius: BorderRadius.circular(20),
            ),
            child: Text('Category: $_selectedCategory', style: AppTypography.labelLg.copyWith(color: AppColors.primary)),
          ),
          const SizedBox(height: 24),
          Text('TITLE / SUMMARY', style: AppTypography.overline),
          const SizedBox(height: 8),
          TextField(
            controller: _titleCtrl,
            style: AppTypography.bodyLg,
            decoration: const InputDecoration(
              hintText: 'e.g. Apollo Blood Test',
            )
          ),
          const SizedBox(height: 24),
          Text('NOTES & EXTRACTED DATA', style: AppTypography.overline),
          const SizedBox(height: 8),
          TextField(
            controller: _notesCtrl,
            style: AppTypography.bodyLg,
            maxLines: 4,
            decoration: const InputDecoration(
              hintText: 'Add notes or review AI extracted text...',
            )
          ),
          const SizedBox(height: 32),
          SizedBox(
             width: double.infinity,
             child: HGPrimaryButton(
               label: 'Save and Categorize',
               onPressed: _submit,
             )
          )
        ]
      )
    );
  }
}
