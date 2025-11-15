Recalculating Photometric Intensity Distributions for Tilted Luminaires
Introduction
Tilting a luminaire alters the spatial distribution of its luminous intensity as perceived from a fixed observer reference. In photometric terms, a luminaire’s candela table (intensity distribution in candelas across angles) must be recomputed when the fixture is tilted so that the intensities are correctly mapped to new directions relative to the observer (e.g. ground level). The goal is to maintain observer-fixed intensity measurements – the luminaire’s output hasn’t changed, but its orientation has, so we need to recalculate which directions (angles) the light is now shining toward. This involves coordinate transformations on the photometric data and careful interpolation between measured angles, following industry-standard methods. We also must ensure the distribution’s reference axes (like the C0 plane) are correctly realigned after tilt, and validate that key properties (like total luminous flux and peak intensity) remain consistent. Below, we outline the algorithms and methods for handling these calculations, including polar coordinate interpolation, spherical coordinate transforms (“rolling” the photometric sphere), and relevant standards (IES and CIE) that guide these procedures.
Photometric Data: C-Planes and Gamma Angles
Standard far-field photometric data (per IES LM-63 and CIE formats) is given in a spherical coordinate system. For Type C photometry (common for luminaires), angles are defined by:
Gamma (vertical angle): 0° is straight down (nadir) and 90° is horizontal, up to 180° (zenith upward)
ransenlightingandcolor.blogspot.com
ransenlightingandcolor.blogspot.com
. It represents elevation from the downward vertical axis.
C (horizontal angle or C-plane): an azimuthal angle around the luminaire, often with C0 in a specified reference direction (e.g. “straight ahead” or East)
ransenlightingandcolor.blogspot.com
. C-planes are vertical planes sliced around the luminaire. For example, C0 and C180 might form one vertical plane, C90 and C270 a perpendicular plane.
A candela table provides luminous intensity values $I(C,\gamma)$ at discrete C-planes and gamma angles (e.g. C at 0°, 10°, … 360°; γ at 0°, 5°, … 180°). These form a 2D grid of intensities on a notional sphere around the luminaire
files.cie.co.at
. The photometric sphere is a concept of the entire 3D luminous intensity distribution around the luminaire, with the luminaire at the center. Each point on this sphere corresponds to a direction $(C,\gamma)$ and has an associated candela value. In visualization, software often shows a “photometric web” or sphere with rings for horizontal angles and ribs for vertical angles
ltioptics.com
. The photometric sphere is aligned to the luminaire’s coordinate system (so 0° gamma is downward, etc.) and by default oriented to some global reference (e.g. C0 pointing East in the IES “CCE” system
docs.agi32.com
). Key idea: When the luminaire is tilted, its photometric sphere rotates relative to the observer’s (global) coordinate system. Physically, it’s as if the sphere of intensities “rolls” to a new orientation on the fixed reference plane (the ground or horizontal plane). Our task is to recalculate the candela values for the observer’s fixed angles (the same ground-relative angles as before) by sampling the original sphere at its new rotated orientation.
Effects of Tilting and Observer-Fixed Perspective
Tilting a luminaire changes which parts of its intensity distribution are directed toward the ground or other targets. From the observer’s perspective (fixed coordinates), the luminaire’s nadir (downward axis) and photometric planes all shift. For example, if a fixture is aimed straight down originally, tilting it by 90° sideways will make its previously downward-facing intensity now shine horizontally
docs.agi32.com
. In general:
A tilt downward (aiming more toward ground) will concentrate the distribution more toward lower gamma angles (closer to 0°).
A tilt upward (aiming higher) moves intensity toward higher gamma angles.
Any tilt rotates the pattern around a horizontal axis, so the C-plane orientation may also shift (depending on which axis is the tilt axis – typically one of the luminaire’s local horizontal axes).
It’s important to maintain observer-fixed intensities, meaning we want to compute “what intensity would an observer see at direction $(C,\gamma)$ in the global coordinate system, after the luminaire has been tilted?” The photometric sphere analogy helps conceptualize this: imagine the luminaire’s luminous intensity distribution as a sphere around it. Tilting the luminaire is like rotating this sphere by the same angle. The sphere itself (the distribution relative to the luminaire) doesn’t change – we’re not altering any candela values on it – but the portion of the sphere that an external observer looks at for a given direction does change. In other words, the points on the sphere corresponding to fixed ground-referenced angles move to new positions. We need to find the intensity values at those new positions. Another way to see it: before tilt, an angle $(C,\gamma)$ in the global frame corresponds to some intensity from the original candela table. After tilting the luminaire, that same global angle will intersect a different point on the luminaire’s photometric sphere (since the luminaire rotated under it). We must retrieve that new intensity by transforming coordinates or equivalently “rolling” the sphere and interpolating between the measured points. The result is a new candela table that appears as if the luminaire had been tested in the tilted position, with intensities reported in the original global coordinate system.
Coordinate Transformation for Tilt (Spherical Rotation)
Recomputing the distribution for a tilt involves a spherical coordinate transformation. There are two common algorithmic approaches: 1. 3D Vector Rotation (Cartesian method):
Each direction in the candela table can be converted to a unit vector in Cartesian coordinates (assuming the luminaire’s photometric center as the origin). For example, using polar-to-Cartesian conversion:
x
=
sin
⁡
γ
cos
⁡
C
,
y
=
sin
⁡
γ
sin
⁡
C
,
z
=
cos
⁡
γ
,
x=sinγcosC,y=sinγsinC,z=cosγ,
with $z$ aligned with the luminaire’s vertical (nadir) axis initially. Tilting the luminaire by an angle $\theta$ about a given axis (say the luminaire’s lateral horizontal axis) can be represented by a rotation matrix applied to these vectors. All intensity directions are rotated by this matrix. Once rotated, each vector corresponds to a new $(C', \gamma')$ in the global frame. The intensity at that new direction should equal the original intensity from the old orientation in the luminaire’s frame. In practice, one inverts this mapping: for each desired output direction $(C_{\text{out}}, \gamma_{\text{out}})$ (often the same grid as the original angles), apply the inverse rotation to get a vector in the original luminaire orientation, then interpolate the original candela table to find the intensity for that vector’s spherical coordinates
publikationen.bibliothek.kit.edu
. This yields the intensity that now lands in direction $(C_{\text{out}}, \gamma_{\text{out}})$ after the tilt. Performing the calculation in Cartesian space simplifies the geometry: “the coordinates of the C-γ system are converted into Cartesian coordinates and the rotations are carried out there”
publikationen.bibliothek.kit.edu
. After rotation, converting back to polar gives the new distribution. 2. Spherical Coordinate Transform (B-β method):
Another method leverages standard photometric coordinate systems. The Illuminating Engineering Society (IES) and CIE define different spherical coordinate schemes for photometry. For instance, Type B photometry (B-β system) is used for floodlights, where B is like a horizontal angle around the beam axis and β is the vertical angle from the beam. A rotation about a horizontal axis in one system can sometimes be represented as a simpler angle offset in another. The CIE Technical Note 010:2019 suggests converting Type C data $(C,\gamma)$ into a (B, β) system where a tilt is applied as an offset in B, then converting back to $(C,\gamma)$
files.cie.co.at
. In essence, this method uses known spherical transformations (given in CIE 121-1996 formulas) to avoid dealing with complex trigonometry directly. For example, if a luminaire’s optical axis needs to be tilted up by X degrees, one can shift the data by X in the appropriate coordinate after conversion
files.cie.co.at
. Bergen (2012) provides an example of such a transform algorithm
files.cie.co.at
. Ultimately, this achieves the same result: rotating the distribution mathematically without physical retesting. In both approaches, it’s crucial to choose the correct axis of rotation corresponding to the luminaire’s tilt direction. Typically, Tilt is defined about the luminaire’s lateral axis (side-to-side axis), so it moves the photometric nadir forward or back
docs.agi32.com
. (In IES terms, Orient would rotate about vertical, Tilt about horizontal lateral axis, etc.
docs.agi32.com
docs.agi32.com
.) The transformation should emulate the real aiming: for example, if the luminaire is tilted 10° up from nadir, we rotate the distribution 10° so that what was previously at γ=10° (off nadir) now lies at γ=0° (nadir) in the new data, etc. The IES’s official coordinate system (LM-72-97 “Counterclockwise from East” or CCE system) defines an order of rotations – Orient, Tilt, Roll, Spin – to position photometric data
docs.agi32.com
. For our purposes, we often just apply a single tilt (and maybe an orientation adjustment) to get the new aiming. The end result is a re-aimed candela distribution. Preserving intensity values: Note that these rotations are rigid transformations on the sphere – they do not change the candela values, only relocate them to new angles. For an ideal point-like distribution, the intensity at a given relative direction stays the same, it’s just measured at a different global angle after tilt. Thus, if done correctly, the total luminous flux and peak intensity of the distribution should remain the same (just re-distributed in angle). This is an important validation check (see below).
Interpolation Methods in Polar Coordinates
Photometric measurements are typically taken at discrete angle increments (often 5° or 2.5° steps). After applying a tilt transform, one generally needs intensity values at angles that do not exactly coincide with the original measured points. Thus, interpolation is required to estimate intensities between measured angles
files.cie.co.at
files.cie.co.at
. The industry-standard approach is to use bilinear interpolation on the candela table (linear in both the C and γ dimensions) unless higher accuracy demands otherwise. In fact, road lighting calculation standards explicitly recommend linear interpolation for intermediate values
files.cie.co.at
. It is the most frequently used method, due to its simplicity and generally sufficient accuracy given reasonably fine measurement grids
files.cie.co.at
. Linear interpolation means for any intermediate angle, intensities are linearly weighted from the nearest measured angles. If needed, this can be done in two steps: interpolate in gamma (vertical) for two surrounding C-planes, then interpolate those results in C (horizontal) – the order does not affect the result
files.cie.co.at
. Higher-order interpolation (quadratic or Lagrange polynomials) can be used if the angular interval is large or if smoother curves are desired
files.cie.co.at
. However, these come at the cost of complexity and potential overshoot. In practice, linear interpolation is most common and supported by standards
files.cie.co.at
, while quadratic or spline interpolation is seldom used in lighting software unless specifically needed for unusual distributions. The CIE 140 road lighting recommendations favor linear interpolation as well
files.cie.co.at
. When performing spherical transformations, one must interpolate on a sphere. Simply doing linear math on C and γ can introduce slight errors for large tilts because the $(C,\gamma)$ grid is not uniform in Cartesian space. For small tilts and fine angle increments, this is usually negligible. If high precision is needed, one can use techniques like spherical linear interpolation (slerp) between the nearest known intensity points on the sphere. But again, typical lighting design practice uses straightforward linear interpolation in the polar coordinate domain, accepting minimal error for the sake of efficiency
files.cie.co.at
. One mitigation is to use a finer angular resolution during transformation so that interpolation error is reduced – some software will internally up-sample the distribution to small increments (e.g. 2.5° or even 1°) before applying transformations
docs.agi32.com
, ensuring that any re-aimed angles land closer to known data points.
“Rolling” the Photometric Sphere: Conceptual Framework
To visualize the process, consider the photometric sphere and reference plane analogy:
Photometric Sphere: an imaginary sphere around the luminaire, with radius large enough that all light can be considered to emanate from near the center (far-field). Every direction from the luminaire corresponds to a point on this sphere. The candela table is essentially a set of points on this sphere with intensity values. We can think of the sphere as “painted” with intensity values in all directions
ltioptics.com
. For example, the nadir direction is one point (at “south pole” of the sphere if down is south), the horizontal directions form an “equator,” etc.
Reference Plane (Observer’s Frame): a fixed coordinate system for the environment, typically with “horizontal” plane (ground) and some reference azimuth (north, east, etc.). Initially, when the luminaire is un-tilted and installed in its standard orientation, its photometric sphere is aligned such that, say, C0 plane points East and gamma 0° points down to the ground
docs.agi32.com
docs.agi32.com
. Now the observer-fixed angles (like “20° above the horizon at due north”) correspond to specific points on the sphere.
Rolling Process (Tilt Rotation): When we tilt the luminaire by some angle, we effectively rotate the photometric sphere relative to the reference frame
files.cie.co.at
. This is analogous to taking the sphere and rolling it so that a different part of it touches the reference horizontal plane. For instance, imagine a point on the sphere that was at the “bottom” (nadir) – after a tilt, that point moves away from bottom and some other point on the sphere takes its place as the new nadir relative to ground. The sphere’s orientation has changed, but the distribution painted on it is the same. In practical terms, the intensity values don’t move on the sphere’s surface, but the coordinates of those values in the observer’s system do change. We need to find, for each observer-fixed direction, which point on the sphere now lies in that direction after the rotation, and use its intensity.
Fixed Angles of Observation: The observer or lighting calculation will query intensities at certain directions (e.g. for illuminance on a point, we need intensity in the direction of that point). These queries are usually defined in the global frame (e.g. aiming angles relative to horizontal). After tilt, the same query direction corresponds to a different $(C,\gamma)$ on the luminaire. So we perform a spherical coordinate transformation to map the observer’s direction to the luminaire’s rotated photometric sphere. In matrix terms, if $R$ is the rotation matrix for the luminaire tilt, and $\mathbf{v}{out}$ is a unit vector pointing to the observer’s desired direction in global coords, then the corresponding original direction on the sphere is $\mathbf{v}{orig} = R^{-1} \mathbf{v}{out}$. We then interpolate the original candela data at the spherical angles of $\mathbf{v}{orig}$ to get the intensity, and assign that to $\mathbf{v}_{out}$ in the new distribution.
Using this analogy, the phrase “rolling the photometric sphere across a reference plane” means the distribution is being rotated such that what was once an inclined orientation is now “flattened” or aligned differently relative to the horizontal plane. This can be especially important in road lighting: for example, a street luminaire is often tested at 0° tilt (pointing straight down). If in the field it is tilted back say 15° (aimed up the road), one can derive the tilted distribution by conceptually rolling the photometric sphere 15° so that the C0 vertical plane (which often corresponds to the luminaire’s optical axis) is now 15° above vertical. The new candela table will show more light at lower gamma angles (since the fixture is aimed upward).
Maintaining Reference Orientation (C0 Plane)
When re-computing a tilted distribution, one must carefully maintain the correct orientation of the photometric data’s reference planes. The C0 plane in the photometric file is usually defined by the lab – often it’s the vertical plane through the luminaire’s “front” or a symmetrical axis. After tilting, if we do nothing else, the C0 plane in the new data might effectively be rotated relative to its original intended direction. To ensure consistency, we often need to apply any additional azimuthal rotation so that the new distribution’s C0 (and other C-planes) are labeled in harmony with the luminaire’s installation orientation. For example, if a luminaire’s C0 plane was originally oriented toward the street, and we tilt the luminaire up, we want the C0 plane in the new photometry to still correspond to the same physical plane (toward the street). If the tilt rotation caused a “twist,” we would correct it by adjusting the Orient/Spin angles. In IES Photometric Toolbox, the user can specify an Orient angle (rotation about vertical) in addition to Tilt, to ensure the photometric web is rotated to the proper heading
docs.agi32.com
. Generally, a pure tilt about a horizontal axis will not by itself change the C0 orientation (it will shift which gamma corresponds to which direction but the C-axis orientation remains fixed if the tilt axis is perpendicular to the C0 plane). However, if tilt is applied about an axis not aligned with the original C0/C90 planes, there could be some azimuthal shift. The algorithm should track this by effectively rotating the distribution in 3D space rather than just pitching it, to keep axes aligned. Using a full 3D rotation matrix (or sequential Orient, Tilt, Roll) handles this inherently – you simply rotate around the correct axis. Validation technique: After computing the tilted distribution, verify certain key orientations: For instance, the photometric nadir in the new file should correspond to the luminaire’s new aiming direction. If we tilted the luminaire 10° up, then the peak candela might shift into what was originally, say, γ=10° in the old data. We check that the new candela table indeed shows that behavior. Another check is to confirm that any symmetry in the original distribution (e.g. a symmetric beam about C0) is preserved, just rotated. The C0 plane in the new data should usually still contain the original candela pattern that was in the plane of tilt. If something ended up in the wrong C-plane, an orientation offset might be wrong. It’s also useful to compare total lumen output and maximum candela of the transformed distribution to the original. These should remain the same (since tilt doesn’t create or destroy light, it only redirects it)
files.cie.co.at
. The CIE TN 010:2019 specifically suggests comparing luminous flux and peak intensity before vs. after the coordinate transform as a validation step
files.cie.co.at
. Significant differences could indicate that the interpolation or sampling was too coarse and the distribution was distorted by the transformation. In practice, if the original angular resolution was too sparse and the tilt is large, one might need to refine the interpolation (as mentioned, possibly by increasing resolution to 2.5° increments or finer)
docs.agi32.com
 to capture the shifted peak accurately. Many photometric software tools handle this by default – for example, Photometric Toolbox will regenerate the photometric web at fine increments when applying rotation to maintain accuracy
docs.agi32.com
.
Examples in Lighting Design Software
Modern lighting software provides features to apply luminaire aiming angles and internally performs the above calculations. For instance, Lighting Analysts Photometric Toolbox (as part of AGi32) has a “Modify Luminaire Test Position” tool where you can input an Orient, Tilt, Roll, Spin and it will output a new IES photometric file with rotated candela values
docs.agi32.com
docs.agi32.com
. Under the hood, the software uses the IES-defined coordinate system (CCE: Counter-Clockwise from East) for rotations
docs.agi32.com
. Orient is a rotation about global vertical (spinning the luminaire horizontally), Tilt is a rotation about the luminaire’s local Y-axis (tilting forward/back)
docs.agi32.com
, Roll about local X-axis, and Spin about the local Z-axis
docs.agi32.com
docs.agi32.com
. By applying these in order, any arbitrary orientation can be achieved
docs.agi32.com
. For example, if you set Tilt = 90° (with Orient = 0), Photometric Toolbox will rotate the photometric sphere so that photometric nadir points to the horizon in the C0 direction
docs.agi32.com
. The resulting candela table would show what was originally downward light now at γ ≈ 90°. DIALux and Relux, similarly, allow you to specify an “aiming angle” or tilt for luminaires and internally recalc the distribution for lighting calculations – typically these use the same principles but the details are abstracted away. The IES photometric file format itself has a legacy provision for tilt data: one can include a TILT= section with factors that modify intensities at various tilt angles
ledochled.se
ledochled.se
. This was primarily used to correct lamp output changes or simple repositioning without a full re-measure. For instance, a separate “TILT” file might give multipliers to apply if a fixture is tilted at 10°, 20°, etc., to approximate the shifted distribution
ledochled.se
. However, this is a coarse method (linear interpolation of lumens or candela multipliers) and not as precise as the full spherical rotation approach described above. Today, comprehensive lighting software directly computes the new distribution via rotation algorithms rather than relying on simple multipliers, especially for complex LED optics.
Conclusion
Recalculating a luminaire’s intensity distribution under tilt involves applying robust geometric transformations coupled with reliable interpolation. Industry-standard practice is to convert the polar candela data to a form where a tilt is easy to apply (either by using rotation matrices in Cartesian space or transforming to an alternate spherical coordinate system), then interpolating as needed to populate a new candela table on the original angle grid
files.cie.co.at
publikationen.bibliothek.kit.edu
. Linear interpolation in the C-γ table is commonly used and recommended by standards for its balance of simplicity and accuracy
files.cie.co.at
. The process can be visualized as “rolling” the photometric sphere of the luminaire, keeping the luminous intensities glued to the sphere while its orientation shifts relative to the observer. By following established algorithms – such as those outlined by the CIE and IES – one ensures the observer-relative intensities are correct after tilt, without needing to physically re-test the luminaire at each new tilt angle. Validation is key: preserving total lumens and peak candela (within numerical tolerance) confirms that the transform is purely rotational
files.cie.co.at
. Ensuring the C0 plane and other reference directions are properly tracked guarantees that the resulting distribution is labeled consistently with the luminaire’s new aiming position. Armed with these methods, lighting engineers and software can accurately model street lights and other luminaires at various tilts, crucial for outdoor lighting design where fixtures are often aimed along roadways or toward targets. The use of spherical interpolation and coordinate transforms as described above is well-established in photometric computation and implemented in lighting design tools, aligning with guidance from the Illuminating Engineering Society and CIE standards to maintain accuracy and reliability in lighting calculations
files.cie.co.at
files.cie.co.at
.
Sources
CIE 2019 Proceedings (Dubnicka et al.) – “Interpolation Methods of I-Tables of Road Lighting Luminaires”
files.cie.co.at
files.cie.co.at
CIE Technical Note 010:2019 – “Determining and Positioning the Optical Beam Axis” (discusses coordinate transformations for intensity distributions)
files.cie.co.at
files.cie.co.at
Lighting Analysts Photometric Toolbox Documentation – “Modify Luminaire Test Position (Orient/Tilt/Roll/Spin)”
docs.agi32.com
docs.agi32.com
IES LM-63 Standard File Format description (LEDochled.se) – explanation of TILT section for photometric files
ledochled.se
ledochled.se
Ransen Lighting Blog – “How to understand photometric polar diagrams” (overview of C-Gamma system and luminaire orientation)
ransenlightingandcolor.blogspot.com
ransenlightingandcolor.blogspot.com
Photopia (LTI Optics) User Guide – concept of photometric sphere and alignment with coordinate system
ltioptics.com
 (illustrating the idea of a photometric sphere aligned to XYZ axes).
Citations

How to understand photometric polar diagrams

https://ransenlightingandcolor.blogspot.com/2016/11/how-to-understand-photometric-polar.html

How to understand photometric polar diagrams

https://ransenlightingandcolor.blogspot.com/2016/11/how-to-understand-photometric-polar.html

How to understand photometric polar diagrams

https://ransenlightingandcolor.blogspot.com/2016/11/how-to-understand-photometric-polar.html
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf

Photopia for SOLIDWORKS and Rhino | Photopia Optical Design Software

https://www.ltioptics.com/en/support-rhino-sw.html

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

[PDF] Comparison of Luminous Intensity Distributions - KIT

https://publikationen.bibliothek.kit.edu/1000142223/142475148
CIE TN 010:2019

https://files.cie.co.at/CIE_TN_010_2019.pdf
CIE TN 010:2019

https://files.cie.co.at/CIE_TN_010_2019.pdf
CIE TN 010:2019

https://files.cie.co.at/CIE_TN_010_2019.pdf

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf
Microsoft Word - CIE 2019 Proceedings - Cover for individual papers.docx

https://files.cie.co.at/x046_2019/x046-PO167.pdf

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm
CIE TN 010:2019

https://files.cie.co.at/CIE_TN_010_2019.pdf
CIE TN 010:2019

https://files.cie.co.at/CIE_TN_010_2019.pdf

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

Modify Luminaire Test Position

https://docs.agi32.com/PhotometricToolbox/Content/Convert_Tool/Modify_Luminaire_Test_Position.htm

LED-armaturer | LED-lampor | Sveriges lägsta grossistpriser! - Terminologi - Av LED expert Kristofer Blockhammar Standard IES Fil Format

https://www.ledochled.se/terminologi/Standard_IES_Fil_Format/

LED-armaturer | LED-lampor | Sveriges lägsta grossistpriser! - Terminologi - Av LED expert Kristofer Blockhammar Standard IES Fil Format

https://www.ledochled.se/terminologi/Standard_IES_Fil_Format/

LED-armaturer | LED-lampor | Sveriges lägsta grossistpriser! - Terminologi - Av LED expert Kristofer Blockhammar Standard IES Fil Format

https://www.ledochled.se/terminologi/Standard_IES_Fil_Format/

How to understand photometric polar diagrams

https://ransenlightingandcolor.blogspot.com/2016/11/how-to-understand-photometric-polar.html
All Sources

ransenli....blogspot
files.cie.co

ltioptics

docs.agi32

publikat...othek.kit

ledochled