n=494 (Grade 2-3 = 98, Grade 4 = 396), nested CV 10 pengulangan

| Model | AUC | CI 95% | Akurasi | Sensitivitas G4 | Spesifisitas G2-3 | Balanced acc. | Macro F1 | Selisih AUC DGR-MRI |
|---|---|---|---|---|---|---|---|---|
| DGR-MRI (Extra Trees) | 0.979 | 0.968-0.989 | 0.915 | 0.908 | 0.940 | 0.924 | 0.879 | - |
| Random Forest | 0.977 | 0.959-0.991 | 0.919 | 0.913 | 0.944 | 0.928 | 0.885 | +0.002 (tidak berbeda bermakna) |
| Logistic Reg. 3 fitur mask | 0.976 | 0.955-0.991 | 0.926 | 0.929 | 0.913 | 0.921 | 0.892 | +0.004 (tidak berbeda bermakna) |
| SVM linear | 0.970 | 0.952-0.983 | 0.913 | 0.910 | 0.928 | 0.919 | 0.877 | +0.010 (DGR-MRI lebih baik) |
| Logistic Reg. Elastic-Net | 0.965 | 0.946-0.980 | 0.910 | 0.906 | 0.930 | 0.918 | 0.873 | +0.014 (DGR-MRI lebih baik) |
| K-Nearest Neighbors | 0.961 | 0.941-0.978 | 0.899 | 0.895 | 0.917 | 0.906 | 0.859 | +0.019 (DGR-MRI lebih baik) |
| Naive Bayes | 0.958 | 0.934-0.977 | 0.908 | 0.907 | 0.915 | 0.911 | 0.870 | +0.021 (DGR-MRI lebih baik) |
| Usia + volume tumor | 0.841 | 0.791-0.885 | 0.741 | 0.739 | 0.750 | 0.744 | 0.678 | +0.138 (DGR-MRI lebih baik) |
| Usia + jenis kelamin | 0.800 | 0.746-0.850 | 0.786 | 0.808 | 0.695 | 0.752 | 0.711 | +0.179 (DGR-MRI lebih baik) |
| Volume tumor | 0.689 | 0.626-0.748 | 0.646 | 0.634 | 0.697 | 0.665 | 0.590 | +0.291 (DGR-MRI lebih baik) |
| Tebak mayoritas | 0.493 | 0.475-0.510 | 0.802 | 1.000 | 0.000 | 0.500 | 0.445 | +0.486 (DGR-MRI lebih baik) |
