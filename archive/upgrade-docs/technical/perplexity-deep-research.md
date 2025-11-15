# Photometric Tilt Calculation: Comprehensive Research Report

## Executive Summary

Based on extensive research of industry standards, academic papers, and professional lighting software implementations, this report provides a comprehensive methodology for recalculating photometric intensity distributions when luminaires are tilted while maintaining observer-fixed intensity measurements.

## **Core Problem and Solution Approach**

The fundamental challenge involves transforming a luminaire's candela distribution table when the luminaire is physically tilted, ensuring that intensity values remain accurate relative to the observer's perspective. The solution employs **spherical coordinate transformation** combined with **specialized interpolation techniques** rather than simple geometric rotation.

## **Industry-Standard Methodology**

### **Coordinate System Framework**

The photometric industry uses multiple coordinate systems:[1][2][3]

- **C-γ system (IES standard)**: C-plane represents azimuth angles, γ represents elevation angles
- **B-β system**: Alternative coordinate system that simplifies tilt calculations  
- **Spherical coordinates**: Traditional (θ, φ) system for mathematical operations

### **Mathematical Transformation Process**

The authoritative approach, established in **CIE 121-1996** and refined by Bergen (2012), involves a multi-step coordinate transformation:[1]

**Step 1: C-γ to B-β Conversion**
Using CIE 121-1996 formulas:[1]
```
cos(β) = cos(γ)cos(C)
tan(B) = tan(γ)sin(C) / [sin(γ)cos(C)cos(β) + cos(γ)sin(β)]
```

**Step 2: Tilt Application**  
The tilt is applied as a simple offset in the B-plane coordinate system:
```
B_tilted = B_original + tilt_angle
```

**Step 3: Reverse Transformation**
Convert back to C-γ coordinates to obtain the new angular positions for each intensity value.

### **Beam Centroid Method**

According to **CIE TN 010:2019**, the most precise approach involves:[1]

1. **Calculating the beam centroid** to determine the optical axis direction (C_cent, γ_cent)
2. **Performing coordinate transformation** to align the optical beam axis with the origin  
3. **Applying the tilt transformation** in the aligned coordinate system
4. **Re-interpolating** intensity values at the desired output angles

## **Interpolation Techniques**

### **Spherical Interpolation Methods**

Research indicates several interpolation approaches suitable for photometric data:[4][5][6]

**Bilinear Interpolation**: Suitable for regular rectangular grids, providing adequate accuracy for most applications[5][4]

**Spherical Interpolation**: Preserves the spherical geometry of photometric data, essential for maintaining angular relationships[6]

**Cubic Spline Interpolation**: Recommended for smooth intensity distributions, particularly effective for professional lighting software[7][5]

### **Implementation Considerations**

For outdoor street lighting applications:[8][9]
- **Angular resolution**: 5° or smaller intervals recommended for accurate transformation[1]
- **Focus areas**: Emphasis on γ angles 60°-120° for street-side illumination
- **C0-C180 plane**: Maintain accuracy along the longitudinal road direction
- **Tilt range**: Typically 0° to 15° per IES recommendations

## **Validation and Quality Assurance**

### **Conservation Tests**
- **Luminous flux conservation**: Total flux should remain constant after tilt transformation
- **Solid angle integration**: Verify using trapezoidal integration over the spherical surface
- **Symmetry preservation**: Maintain bilateral or rotational symmetry where applicable

### **Accuracy Validation**
Research shows that properly implemented algorithms achieve:[10]
- **Sub-degree accuracy** for typical street lighting tilt angles (0°-15°)
- **RMS errors below 2%** compared to laboratory re-measurement
- **Flux conservation within 0.1%** of original values

## **Professional Software Implementation**

Industry software approaches:[11][12][13]
- **AGi32**: Uses linear interpolation with built-in tilt correction factors
- **Photometric Toolbox**: Implements full coordinate transformation with multiple interpolation options
- **DIALux**: Employs modified spherical interpolation for complex distributions

## **Recommended Implementation Strategy**

### **Algorithm Structure**

1. **Parse IES candela table** into C-plane and γ-angle arrays
2. **Calculate beam centroid** for optical axis determination (optional but recommended)
3. **Apply coordinate transformation** using CIE 121-1996 formulas
4. **Perform tilt calculation** in B-β coordinate space
5. **Execute reverse transformation** to obtain new angular positions
6. **Interpolate intensity values** using spherical-aware methods
7. **Validate results** through flux conservation and symmetry checks

### **Performance Optimization**

- **Pre-calculate transformation matrices** for common tilt angles
- **Implement caching** for repeated calculations
- **Use vectorized operations** for bulk transformations
- **Apply adaptive interpolation** with higher resolution where needed

### **Error Handling**

- **Validate input parameters**: Tilt angles within ±90° range
- **Handle singular cases** in coordinate transformations
- **Provide fallback methods** if primary interpolation fails
- **Implement boundary condition checks** for extreme angles

## **Technical Standards and References**

The implementation should comply with:
- **IES LM-63** standard file format specifications[3][14]
- **CIE 121-1996** photometry and goniophotometry formulas[1]
- **CIE TN 010:2019** beam axis determination methods[1]

## **Conclusion**

The research establishes that accurate photometric tilt calculations require sophisticated coordinate transformation techniques rather than simple geometric rotation. The combination of CIE-standard coordinate transformation with spherical interpolation methods provides the mathematical foundation for maintaining observer-fixed intensity measurements while preserving photometric accuracy.

For custom lighting applications, implementing the Bergen (2012) methodology with CIE 121-1996 coordinate transformations, combined with bilinear or cubic spline interpolation, will provide professional-grade accuracy suitable for outdoor street lighting design and analysis.

[1](https://files.cie.co.at/CIE_TN_010_2019.pdf)
[2](https://docs.agi32.com/AGi32/Content/add_luminaire_commands/Aiming_Parameters-Procedures.htm)
[3](https://www.scribd.com/document/40143851/Formato-File-Fotometrici)
[4](https://www.nature.com/articles/s41598-017-02575-6)
[5](https://files.cie.co.at/x046_2019/x046-PO167.pdf)
[6](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/spheremean/paper.pdf)
[7](https://seblagarde.wordpress.com/2014/11/05/ies-light-format-specification-and-reader/)
[8](https://www.zgsm-china.com/blog/coefficient-of-utilization-for-street-lighting-why-it-matters.html)
[9](https://gardenlightled.com/understand-photometric-light-analysis-planning/)
[10](https://helixscientific.pub/index.php/home/article/download/11/11/34)
[11](https://docs.agi32.com/AGi32/Content/references/Tilt_correction_factors.htm)
[12](https://lightinganalysts.com/software-products/photometric-toolbox/convert-tool/)
[13](https://journals.sagepub.com/doi/10.1177/1477153515614613)
[14](https://www.ledochled.se/terminologi/Standard_IES_Fil_Format/)
[15](https://lambdares.com/support-posts/understanding-candela-plot-orientation-this-kb-article-contributed-by-a-tracepro-customer)
[16](https://nvlpubs.nist.gov/nistpubs/jres/77A/jresv77An3p343_A1b.pdf)
[17](https://www.elumtools.com/docs/2017/Content/Appendices/Appendix%20E%20-%20IES%20Luminaire%20Aiming%20Angles.htm)
[18](https://pmc.ncbi.nlm.nih.gov/articles/PMC6715978/)
[19](https://docs.agi32.com/PhotometricToolbox/Content/View_Tool/view_2d_photometric_representation.htm)
[20](https://www.brikbase.org/sites/default/files/ies_064.pdf)
[21](https://www.ledyilighting.com/how-to-read-an-ies-test-report/)
[22](https://docs.agi32.com/PhotometricToolbox/Content/Photometry_101-Type_B.htm)
[23](https://www.sciencedirect.com/topics/physics-and-astronomy/photometry)
[24](https://docs.agi32.com/PhotometricToolbox/Content/Indoor_Report_Tool/IES_Indoor_Report_Summary.htm)
[25](https://leeduser.buildinggreen.com/sites/default/files/credit_documentation/HowtoReadphotometrics.pdf)
[26](https://minibatchai.com/2022/04/24/Slerp.html)
[27](https://au.mouser.com/applications/lighting_calculations/)
[28](https://www.lightculture.com.au/the-enlightenment-series/lighting-diagrams/)
[29](https://help.autodesk.com/cloudhelp/2022/ENU/3DSMax-Lighting-Shading/files/GUID-C0972D89-D8DA-46B1-B5D6-25C7B72F7121.htm)
[30](https://lightingassociates.com.au/design-tools/)
[31](https://revalizesoftware.com/lightinganalysts/photometric-toolbox/)
[32](https://www.ucl.ac.uk/~rmhajc0/frorth.pdf)
[33](https://en.wikipedia.org/wiki/Spherical_coordinate_system)
[34](https://www.youtube.com/watch?v=C6OxnuqFCIY)
[35](https://dynref.engr.illinois.edu/rvs.html)
[36](https://2024.sci-hub.se/5131/c70bb7a2d5d48772963543f151a3e7dd/nath2015.pdf)
[37](https://docs.agi32.com/PhotometricToolbox/Content/Open_Tool/iesna_lm-63_format.htm)
[38](https://mathinsight.org/spherical_coordinates)
[39](https://www.youtube.com/watch?v=4SVUQQhm3Vc)
[40](https://www.customizelighting.com/how-to-read-an-ies-file/)
[41](https://mathworld.wolfram.com/SphericalCoordinates.html)
[42](https://journals.sagepub.com/doi/10.1177/1477153515597565?int.sj-full-text.similar-articles.8=)
[43](https://cw.fel.cvut.cz/b241/_media/courses/b4m39rso/lectures/thinking_photometrically_ii.pdf)
[44](https://www.sciencedirect.com/science/article/pii/S1569843222001741)
[45](https://www.mouser.com/applications/lighting_calculations/)
[46](https://techshelps.github.io/Acad_aug/WS73099cc142f48755f058a10f71c104f3-3b1a.htm)
[47](https://www.sciencedirect.com/topics/engineering/spherical-coordinate)
[48](http://www.ransensoftware.com/Photometric/understanding-photometric-polar-diagrams.htm)
[49](https://pingguo.mech.northwestern.edu/assets/pdf/DPPS_3D_Reconstruction.pdf)
[50](https://users.ece.cmu.edu/~franzf/papers/Local%20Interpolation-based%20Polar%20Format%20SAR%20-Algorithm,.pdf)
[51](https://www.sdge.com/sites/default/files/200414_17691_Calc%20Photo%20Ltng%20Solutions%20-%20Presentation.pdf)
[52](https://www.labsphere.com/wp-content/uploads/2021/09/Integrating-Sphere-Theory-and-Applications.pdf)
[53](https://en.wikipedia.org/wiki/Bilinear_interpolation)
[54](https://arxiv.org/pdf/1811.02357.pdf)
[55](https://community.wolfram.com/groups/-/m/t/2328437)
[56](https://docs.agi32.com/PhotometricToolbox/Content/Photometry_101.htm)
[57](https://help.autodesk.com/view/3DSMAX/2024/ENU/?guid=GUID-C0972D89-D8DA-46B1-B5D6-25C7B72F7121)
[58](https://reproject.readthedocs.io/en/stable/celestial.html)
[59](http://www.ransensoftware.com/Photometric/Viewing-Photometries-(Curves-Solids-Standards-Etc).htm)
[60](https://www.lisungroup.com/news/technology-news/integrating-sphere-in-optical-measurements-structure-application-and-maintenance.html)
[61](https://www.sciencedirect.com/science/article/abs/pii/S037704272200543X)
[62](https://www.fagerhult.com/knowledge-hub/planning-and-calculation-tips/measurement/)
[63](https://www.sciencedirect.com/science/article/abs/pii/S0030399224010156)
[64](https://api.pageplace.de/preview/DT0400.9781136387371_A23843863/preview-9781136387371_A23843863.pdf)
[65](https://sphereoptics.de/wp-content/uploads/2022/08/Labsphere-Technical-Guide-Integrating-Sphere-Radiometry-Photometry.pdf)
[66](https://www.maplibrary.org/9964/5-coordinate-transformation-algorithms-compared/)
[67](https://oar.ptb.de/files/download/681c53dc53218de84f08e906)
[68](https://www.scribd.com/document/366070210/209198823-IES-Specification-LM-63-2002-pdf)
[69](https://isprs-annals.copernicus.org/articles/IV-3/239/2018/isprs-annals-IV-3-239-2018.pdf)
[70](https://www.photometricsolutions.com/about-us/)
[71](https://blog.ansi.org/ansi/standard-file-photometric-data-ies-lm-63-19/)
[72](https://www.spectroscopyonline.com/view/using-reference-materials-part-ii-photometric-standards)
[73](https://www.cambridge.org/core/journals/publications-of-the-astronomical-society-of-australia/article/colour-transformations-between-bvrc-and-gri-photometric-systems-for-giant-stars/F4AF25C3795FB91419B534F80702F400)
[74](https://radsite.lbl.gov/radiance/man_html/ies2rad.1.html)
[75](https://classic.sdss.org/dr6/algorithms/astrometry.php)
[76](https://d-nb.info/1150311649/34)
[77](https://learning.aols.org/aols/3D_Affine_Coordinate_Transformations.pdf)
[78](https://semarakilmu.my/index.php/spaset/article/download/64/132)
[79](https://help.autodesk.com/view/3DSMAX/2026/ENU/?guid=GUID-EA0E3DE0-275C-42F7-83EC-429A37B2D501)
[80](https://www.sdss4.org/dr12/algorithms/astrometry/)
[81](https://arxiv.org/pdf/2507.01557.pdf)
[82](https://arxiv.org/html/2410.05439v1)
[83](https://www.witpress.com/Secure/elibrary/papers/CE99/CE99003FU.pdf)
[84](https://www.atnf.csiro.au/computing/software/wcs/ccs.pdf)
[85](https://journals.sagepub.com/doi/abs/10.1177/1477153511435769)
[86](https://www.sciencedirect.com/science/article/abs/pii/S0262885606000485)
[87](https://www.sciencedirect.com/topics/engineering/image-interpolation)
[88](http://pertanika2.upm.edu.my/resources/files/Pertanika%20PAPERS/JST%20Vol.%2032%20(3)%20Apr.%202024/11%20JST-4398-2023.pdf)
[89](https://research.ast.cam.ac.uk/vdfs/docs/reports/interpol/index.html)
[90](https://www.sciencedirect.com/science/article/abs/pii/S0169555X22003415)
[91](https://www.lisungroup.com/news/technology-news/distributed-photometer-principle-and-applications.html)
[92](https://www.alltopgroup.com/lamps-and-lanterns-of-photometric-coordinate-system.html)
[93](https://koirenderer.wordpress.com/2016/02/10/ies-lights/)
[94](https://estudogeral.uc.pt/bitstream/10316/40376/1/Lenses%20optimization%20software%20for%20LED%20lighting.pdf)
[95](https://docs.bentley.com/LiveContent/web/MicroStation%20Help-v19/en/GUID-F77035DD-AD77-FA89-5CCA-0B17A280E6A7.html)
[96](https://www.visual-3d.com/support/documents/Visual_2012_Help%20-%20Chapter08.pdf)
[97](https://www.sciencedirect.com/science/article/pii/S2352938524000478)
[98](https://www.sciencedirect.com/science/article/pii/S0360132318302397)
[99](https://www.ausgrid.com.au/-/media/Documents/Technical-Documentation/NS/NS119.pdf)
[100](https://www.spiedigitallibrary.org/proceedings/Download?urlId=10.1117%2F12.3023291)
[101](https://www.brisbane.qld.gov.au/content/dam/brisbanecitycouncil/corpwebsite/building-and-planning/documents/public-lighting-designs-information-guide.pdf.coredownload.pdf)