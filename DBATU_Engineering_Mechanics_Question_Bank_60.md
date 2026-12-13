# DBATU Engineering Mechanics

## 60-question bank with answer key

Prepared from the current official DBATU syllabus index and the latest official common first-year B.Tech. syllabus PDF located there for affiliated colleges, effective AY 2024-25. The document lists Engineering Mechanics as course 24AF1EMES104, Semester I, ESC, 3 credits, with five modules of six hours each.

Official sources:

- [DBATU syllabus index](https://dbatu.ac.in/syllabus-2/)
- [DBATU First Year syllabus page](https://dbatu.ac.in/first-year-common-to-all-b-tech/)
- [Official common first-year syllabus PDF, effective AY 2024-25](https://dbatu.ac.in/wp-content/uploads/2024/09/First-Year-B.Tech-syllabus-common-to-all-Branches_for_Affiliated-Institutes_as-per-NEP_w.e.f._2024-25.pdf)

The questions are original practice questions aligned to the official course contents; they are not copied from an examination paper. Take \(g=9.81\,m/s^2\) unless another value is stated.

## Module 1 - Introduction and Fundamental Principles

1. What are the two broad purposes of engineering analysis and design? **Answer:** To predict or evaluate structural/mechanical behavior and to design safe, functional, and economical systems.
2. Explain idealization of an engineering problem. **Answer:** Replace a real system by a simplified model, such as a particle, rigid body, two-dimensional body, ideal support, or ideal load, while retaining the behavior needed for analysis.
3. Name three common idealized supports and state their usual reaction components in a plane. **Answer:** Roller: one normal reaction; pin/hinge: two force components; fixed support: two force components and a moment.
4. What is a free-body diagram (FBD)? **Answer:** A diagram of an isolated body showing every external force, couple, support reaction, and relevant dimension acting on it.
5. Resolve a 500 N force inclined at 30 degrees above the positive x-axis into rectangular components. **Answer:** \(F_x=433.0\,N\), \(F_y=250.0\,N\).
6. Two perpendicular forces of 3 kN and 4 kN act at a point. Find their resultant. **Answer:** \(R=5\,kN\), at \(53.13\) degrees to the 3 kN force.
7. Define the moment of a force about a point and state its scalar expression. **Answer:** The turning effect of a force about the point; \(M=F d_perp\), with sign according to rotation sense.
8. A 100 N couple has an arm of 0.40 m. Find its moment. **Answer:** \(M=40\,N m\).
9. State Varignon's theorem. **Answer:** The moment of a resultant about any point equals the algebraic sum of the moments of its component forces about the same point.
10. State Lami's theorem for a body in equilibrium under three concurrent, non-parallel forces. **Answer:** \(F_1/sin(alpha)=F_2/sin(beta)=F_3/sin(gamma)\), where each angle is opposite its corresponding force.
11. Two forces of magnitudes 10 N and 6 N act at 60 degrees. Find the resultant magnitude. **Answer:** \(R=sqrt(10^2+6^2+2(10)(6)cos60)=sqrt(196)=14\,N\).
12. Distinguish between a force system and a couple. **Answer:** A force system is a set of forces acting on a body; a couple is two equal, opposite, parallel forces separated by a distance, producing a pure moment and no resultant force.

## Module 2 - Equilibrium

13. State the analytical conditions of equilibrium for a coplanar rigid body. **Answer:** \(sum F_x=0\), \(sum F_y=0\), and \(sum M_O=0\).
14. What is the difference between concurrent and non-concurrent coplanar force systems? **Answer:** All lines of action meet at one point in a concurrent system; they do not all meet at one point in a non-concurrent system.
15. A 200 N force acts to the right and a 150 N force acts to the left on a body. What additional horizontal force is required for equilibrium? **Answer:** 50 N to the left.
16. A 6 m simply supported beam carries a 12 kN point load at its center. Find the two support reactions. **Answer:** Each reaction is 6 kN upward.
17. Find the centroid of a uniform triangular lamina of height h measured from its base. **Answer:** It lies on the median, at \(h/3\) from the base, or \(2h/3\) from the vertex.
18. Find the centroid of a 100 mm by 60 mm uniform rectangle measured from its lower-left corner. **Answer:** \((50,30)\,mm\).
19. A uniform L-section is formed by joining a 100 mm by 20 mm rectangle along the bottom to a 20 mm by 80 mm rectangle along the left, without double-counting the 20 mm by 20 mm overlap. State the centroid method. **Answer:** Divide into the two rectangles, subtract the overlap, and use \(bar{x}=sum A_i x_i/sum A_i\), \(bar{y}=sum A_i y_i/sum A_i\).
20. State the parallel-axis theorem for a plane area. **Answer:** \(I_x=I_G+A d^2\), where \(I_G\) is about the centroidal parallel axis and d is the axis separation.
21. Find the second moment of area of a rectangle of breadth b and depth h about its centroidal horizontal axis. **Answer:** \(I_x=b h^3/12\).
22. State Coulomb's laws of dry friction in ideal form. **Answer:** Friction opposes impending/actual motion, is proportional to normal reaction up to its limiting value, and is approximately independent of apparent contact area.
23. A 500 N block rests on a rough horizontal surface with coefficient of friction 0.30. Find the limiting friction. **Answer:** \(F_lim=mu N=0.30(500)=150\,N\).
24. Define angle of friction and relate it to coefficient of friction. **Answer:** It is the angle between the resultant reaction and the normal reaction at limiting friction; \(tan(phi)=mu\).

## Module 3 - Beams and Trusses

25. Define a simply supported beam. **Answer:** A beam supported by a pin at one end and a roller at the other, allowing rotation and producing three independent planar reaction components.
26. Name four common beam types. **Answer:** Simply supported, cantilever, fixed, and continuous beam.
27. Name three common beam loads. **Answer:** Point load, uniformly distributed load, and uniformly varying load.
28. A 4 m simply supported beam carries a 10 kN point load 1 m from the left support. Find the reactions. **Answer:** Left reaction 7.5 kN upward; right reaction 2.5 kN upward.
29. A 5 m cantilever carries a 4 kN point load at its free end. Find the fixed-end shear and moment. **Answer:** Shear reaction 4 kN upward; fixing moment \(=20\,kN m\), opposing the load's rotation.
30. What is a continuous beam? **Answer:** A beam extending over more than two supports; the three-support case is included in this syllabus.
31. What is a truss? **Answer:** A framework of straight, slender members connected at their ends, usually idealized with pin joints and loads applied at joints.
32. Distinguish between a perfect, deficient, and redundant plane truss using m and j. **Answer:** Perfect: \(m=2j-3\); deficient: \(m<2j-3\); redundant: \(m>2j-3\), where m is members and j is joints.
33. State the assumptions used in ideal analysis of a simple plane truss. **Answer:** Members are straight two-force members, joints are frictionless pins, loads act at joints, and member self-weight is neglected or lumped at joints.
34. In the method of joints, what equations are written at each joint? **Answer:** \(sum F_x=0\) and \(sum F_y=0\).
35. In the method of sections, what is the maximum number of unknown member forces normally cut for direct solution in a plane truss? **Answer:** Three, because only three independent equilibrium equations are available for the cut section.
36. A triangular truss has 3 joints and 3 members. Is it perfect by the condition \(m=2j-3\)? **Answer:** Yes; \(3=2(3)-3\), so it is a perfect plane truss if stable and properly arranged.

## Module 4 - Kinematics of Particle

37. Distinguish between distance and displacement. **Answer:** Distance is the scalar path length; displacement is the vector change in position from initial to final point.
38. Define velocity and acceleration. **Answer:** Velocity is the time rate of change of displacement; acceleration is the time rate of change of velocity.
39. State the three constant-acceleration equations of rectilinear motion. **Answer:** \(v=u+at\), \(s=ut+at^2/2\), and \(v^2=u^2+2as\).
40. A particle starts from rest and accelerates at 2 m/s^2 for 8 s. Find its velocity and displacement. **Answer:** \(v=16\,m/s\); \(s=64\,m\).
41. A car moving at 20 m/s stops uniformly in 5 s. Find its acceleration and stopping distance. **Answer:** \(a=-4\,m/s^2\); \(s=50\,m\).
42. A body is dropped from rest from a height of 19.62 m. Find its time of fall and impact speed. **Answer:** \(t=2\,s\); \(v=19.62\,m/s\) downward.
43. A projectile is launched at 20 m/s at 30 degrees above the horizontal. Find its time of flight and maximum height. **Answer:** \(T=2.04\,s\); \(H=5.10\,m\), using \(g=9.81\,m/s^2\).
44. For a projectile with speed u and angle theta, state its horizontal range on level ground. **Answer:** \(R=u^2 sin(2theta)/g\).
45. What is a motion diagram? **Answer:** A sequence or graph showing positions, velocities, or accelerations of a moving particle at successive times.
46. A particle has position \(s=t^3-3t^2+2t\) m. Find velocity and acceleration at \(t=2\) s. **Answer:** \(v=3t^2-6t+2=2\,m/s\); \(a=6t-6=6\,m/s^2\).
47. Define relative velocity of particle A with respect to particle B. **Answer:** \(v_AB=v_A-v_B\), the velocity of A observed from a frame moving with B.
48. A boat moves at 5 m/s due east relative to water, while the river flows at 3 m/s due north. Find the boat's ground speed and direction. **Answer:** \(5.83\,m/s\), \(30.96\) degrees north of east.

## Module 5 - Kinetics and Work, Power, Energy

49. State D'Alembert's principle for a translating particle. **Answer:** Add an inertia force \(-ma\) to the real forces so that the system is treated as in static equilibrium: \(sum F-ma=0\).
50. A 10 kg body is acted on by a net horizontal force of 30 N. Find its acceleration. **Answer:** \(a=F/m=3\,m/s^2\).
51. Define work done by a constant force. **Answer:** \(W=F s cos(theta)\), where theta is the angle between force and displacement.
52. A 50 N force moves a body 8 m in its direction. Find the work done. **Answer:** \(400\,J\).
53. State the gravitational potential energy of a mass m at height h relative to a datum. **Answer:** \(V=mgh\).
54. Find the kinetic energy of a 4 kg body moving at 6 m/s. **Answer:** \(T=mv^2/2=72\,J\).
55. State the rotational kinetic energy of a rigid body with mass moment of inertia I and angular speed omega. **Answer:** \(T=I omega^2/2\).
56. A 2 kg block slides from rest down a frictionless height of 5 m. Find its speed at the bottom. **Answer:** \(v=sqrt(2gh)=9.90\,m/s\).
57. Define power and give its instantaneous expression for a force acting on a moving particle. **Answer:** Power is the rate of doing work; \(P=F dot v\).
58. State the impulse-momentum principle. **Answer:** The impulse of the resultant force over a time interval equals the change in linear momentum: \(integral F dt=m v_2-m v_1\).
59. A 2 kg ball moving at 6 m/s strikes a stationary 1 kg ball and they stick together. Find their common speed. **Answer:** By momentum conservation, \(v=(2)(6)/(2+1)=4\,m/s\).
60. State the coefficient of restitution for a direct central impact. **Answer:** \(e=(relative\ separation\ speed)/(relative\ approach\ speed)=(v_2-v_1)/(u_1-u_2)\), using consistent signs along the line of impact.

## Coverage check

| Module | Official syllabus focus | Questions |
|---|---|---:|
| 1 | Fundamentals, force systems, moments, couples, Lami and Varignon | 1-12 |
| 2 | Equilibrium, centroids, moment of inertia, friction | 13-24 |
| 3 | Beams, reactions, trusses and analysis methods | 25-36 |
| 4 | Rectilinear motion, gravity, projectile motion, relative velocity | 37-48 |
| 5 | D'Alembert, kinetics, work, energy, power, collisions, impulse | 49-60 |

