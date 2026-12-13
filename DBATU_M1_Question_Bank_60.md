# DBATU Engineering Mathematics-I (M1)

## 60-question bank with answer key

Prepared from the current syllabus listing on the official Dr. Babasaheb Ambedkar Technological University website and the official NEP 2020 First Year detailed syllabus PDF for Computer Engineering (effective AY 2023–24). The official document identifies Engineering Mathematics-I as course COEES113, Semester I, 4 credits, with five units of seven hours each.

Official sources:

- [DBATU syllabus index](https://dbatu.ac.in/syllabus-2/)
- [DBATU First Year syllabus page](https://dbatu.ac.in/first-year-common-to-all-b-tech/)
- [Official NEP 2020 First Year detailed syllabus PDF](https://dbatu.ac.in/wp-content/uploads/2023/08/deptR-NEP-First_Year_Detailed.pdf)

The questions are original practice questions aligned to the listed topics; they are not copied from an examination paper.

## Unit 1 — Linear Algebra: Matrices

1. Find the inverse of \(A=\begin{bmatrix}2&1\\5&3\end{bmatrix}\) by Gauss–Jordan elimination. **Answer:** \(A^{-1}=\begin{bmatrix}3&-1\\-5&2\end{bmatrix}\).
2. Reduce \(\begin{bmatrix}1&2&3\\2&4&6\\1&1&1\end{bmatrix}\) to normal form and state its rank. **Answer:** Rank \(=2\); normal form \(\operatorname{diag}(1,1,0)\).
3. Determine the rank of \(\begin{bmatrix}1&2&3\\2&4&7\\1&1&2\end{bmatrix}\). **Answer:** Rank \(=3\).
4. Test the consistency of \(x+y+z=3,\ 2x+3y+4z=8,\ x+2y+3z=5\). **Answer:** Consistent; infinitely many solutions, \(x=1, y=2-t, z=t\).
5. Solve \(x+2y-z=2,\ 2x+4y-2z=4\). **Answer:** Infinitely many solutions; let \(y=s,z=t\), then \(x=2-2s+t\).
6. Find the eigenvalues of \(\begin{bmatrix}4&1\\2&3\end{bmatrix}\). **Answer:** \(\lambda=5,2\).
7. Find an eigenvector corresponding to \(\lambda=5\) for the matrix in Question 6. **Answer:** Any non-zero multiple of \((1,1)^T\).
8. Verify the eigenvalue sum and product for \(A=\begin{bmatrix}1&2\\3&4\end{bmatrix}\). **Answer:** Eigenvalues \((5\pm\sqrt{33})/2\); sum \(=5=\operatorname{tr}A\), product \(=-2=\det A\).
9. State the Cayley–Hamilton theorem. **Answer:** Every square matrix satisfies its own characteristic equation \(p(A)=0\).
10. Use Cayley–Hamilton to find \(A^{-1}\) for \(A=\begin{bmatrix}1&1\\1&2\end{bmatrix}\). **Answer:** Characteristic equation \(A^2-3A+I=0\); hence \(A^{-1}=3I-A=\begin{bmatrix}2&-1\\-1&1\end{bmatrix}\).
11. Find the eigenvalues and eigenvectors of \(\operatorname{diag}(2,3,5)\). **Answer:** Eigenvalues 2, 3, 5 with eigenvectors along \(e_1,e_2,e_3\), respectively.
12. For \(x+2y+3z=6,\ 2x+4y+6z=12,\ 3x+6y+9z=18\), state the rank and nature of solutions. **Answer:** Rank of coefficient and augmented matrices is 1; infinitely many solutions.

## Unit 2 — Partial Differentiation

13. If \(z=x^2y+\sin(xy)\), find \(z_x\) and \(z_y\). **Answer:** \(z_x=2xy+y\cos(xy)\), \(z_y=x^2+x\cos(xy)\).
14. Find \(\partial^2 z/\partial x\partial y\) for \(z=x^3y^2+e^{xy}\). **Answer:** \(6x^2y+e^{xy}(1+xy)\).
15. Verify Euler’s theorem for \(u=x^2+y^2\). **Answer:** \(xu_x+yu_y=2u\); degree 2.
16. If \(u=x^3+3x^2y+3xy^2+y^3\), find \(xu_x+yu_y\). **Answer:** \(3u\), since \(u\) is homogeneous of degree 3.
17. Find the total differential of \(z=x^2y+yz^2\) treating \(z=z(x,y)\) implicitly. **Answer:** \(dz=(2xy)dx+(x^2+z^2)dy+2yz\,dz\); equivalently \((1-2yz)dz=2xy\,dx+(x^2+z^2)dy\).
18. If \(x=u+v, y=u-v\), find \(\partial(f,g)/\partial(u,v)\) in terms of \(\partial(f,g)/\partial(x,y)\). **Answer:** \(\partial(f,g)/\partial(u,v)=-2\,\partial(f,g)/\partial(x,y)\).
19. Find \(du/dt\) when \(u=x^2+y^2\), \(x=t^2\), \(y=\sin t\). **Answer:** \(du/dt=4t^3+2\sin t\cos t\).
20. Show that \(f(x,y)=x^2+2xy+y^2\) is homogeneous and state its degree. **Answer:** \(f(tx,ty)=t^2f(x,y)\); degree 2.
21. If \(u=\ln(x^2+y^2)\), find \(xu_x+yu_y\). **Answer:** 2.
22. For \(z=e^{x+y}\), calculate \(z_x-z_y\). **Answer:** 0.
23. Find the first and second partial derivatives of \(z=\ln(x^2+y^2)\). **Answer:** \(z_x=2x/(x^2+y^2)\), \(z_y=2y/(x^2+y^2)\); \(z_{xx}=2(y^2-x^2)/(x^2+y^2)^2\), \(z_{yy}=2(x^2-y^2)/(x^2+y^2)^2\).
24. If \(u=f(x-y,y-z,z-x)\), find \(u_x+u_y+u_z\). **Answer:** 0.

## Unit 3 — Applications of Partial Differentiation

25. Find the Jacobian \(\partial(u,v)/\partial(x,y)\) for \(u=x+y, v=x-y\). **Answer:** \(-2\).
26. Find \(\partial(u,v)/\partial(x,y)\) for \(u=x^2-y^2, v=2xy\). **Answer:** \(4(x^2+y^2)\).
27. State two standard properties of Jacobians. **Answer:** Reciprocal property: \(\partial(u,v)/\partial(x,y)\cdot\partial(x,y)/\partial(u,v)=1\); interchange of two variables changes the sign.
28. Expand \(e^x\cos y\) about \((0,0)\) up to second-degree terms. **Answer:** \(1+x+(x^2-y^2)/2\).
29. Find the Maclaurin expansion of \(\ln(1+x+y)\) up to second degree. **Answer:** \(x+y-(x+y)^2/2\).
30. Find and classify the stationary point of \(f=x^2+y^2-4x-6y+13\). **Answer:** Stationary point \((2,3)\); minimum value 0.
31. Classify the stationary point of \(f=x^2-y^2\). **Answer:** \((0,0)\) is a saddle point.
32. Find the maximum and minimum of \(f=x+y\) subject to \(x^2+y^2=1\). **Answer:** Maximum \(\sqrt2\) at \((1/\sqrt2,1/\sqrt2)\); minimum \(-\sqrt2\) at the opposite point.
33. Use Lagrange multipliers to find the extrema of \(xy\) subject to \(x^2+y^2=1\). **Answer:** Maximum \(1/2\) at \(x=y=\pm1/\sqrt2\); minimum \(-1/2\) at \(x=-y=\pm1/\sqrt2\).
34. For \(f=x^2+4xy+y^2\), determine the nature of the stationary point at the origin. **Answer:** Saddle point because the Hessian determinant is \(4-16<0\).
35. Find the Jacobian of \(u=x/y, v=xy\). **Answer:** \(\partial(u,v)/\partial(x,y)=2x/y\).
36. Find the second-degree Taylor polynomial of \(f(x,y)=\sin x\,e^y\) about \((0,0)\). **Answer:** \(x+xy\).

## Unit 4 — Reduction Formulae and Tracing of Curves

37. Derive the reduction relation for \(I_n=\int_0^{\pi/2}\sin^n x\,dx\). **Answer:** \(I_n=\frac{n-1}{n}I_{n-2}\), with \(I_0=\pi/2, I_1=1\).
38. Evaluate \(\int_0^{\pi/2}\sin^5x\,dx\). **Answer:** \(8/15\).
39. Evaluate \(\int_0^{\pi/2}\cos^6x\,dx\). **Answer:** \(5\pi/32\).
40. State the reduction formula for \(I_{m,n}=\int_0^{\pi/2}\sin^m x\cos^n x\,dx\) when reducing the sine power. **Answer:** \(I_{m,n}=\frac{m-1}{m+n}I_{m-2,n}\).
41. Evaluate \(\int_0^{\pi/2}\sin^3x\cos^2x\,dx\). **Answer:** \(2/15\).
42. Identify the symmetry of \(y^2=4ax\). **Answer:** Symmetric about the x-axis; it is a right-opening parabola with vertex at the origin.
43. Identify the symmetry and asymptotes of \(xy=c^2\). **Answer:** Symmetric about both coordinate axes and the origin; asymptotes are the coordinate axes.
44. Trace \(x^2+y^2=a^2\). **Answer:** Circle centered at the origin with radius \(a\).
45. Give the polar form of the cardioid commonly written as \(r=a(1+\cos\theta)\). **Answer:** It is symmetric about the polar axis, has a cusp at the pole, and maximum radius \(2a\).
46. For the parametric curve \(x=a\cos t, y=a\sin t\), eliminate the parameter. **Answer:** \(x^2+y^2=a^2\), a circle.
47. Find the slope of the tangent to \(x=a\cos t, y=a\sin t\). **Answer:** \(dy/dx=-\cot t\).
48. State the standard polar-coordinate area formula for a curve \(r=f(\theta)\). **Answer:** \(A=\frac12\int_{\alpha}^{\beta}r^2\,d\theta\).

## Unit 5 — Multiple Integrals

49. Evaluate \(\int_0^1\int_0^2(x+y)\,dy\,dx\). **Answer:** 3.
50. Reverse the order of integration for \(\int_0^1\int_x^1 f(x,y)\,dy\,dx\). **Answer:** \(\int_0^1\int_0^y f(x,y)\,dx\,dy\).
51. Evaluate \(\int_0^a\int_0^x dy\,dx\). **Answer:** \(a^2/2\).
52. Convert \(x^2+y^2\le a^2\) to polar coordinates. **Answer:** \(0\le r\le a,\ 0\le\theta\le2\pi\).
53. Evaluate \(\iint_{x^2+y^2\le a^2}1\,dA\) using polar coordinates. **Answer:** \(\pi a^2\).
54. Evaluate \(\int_0^{\pi/2}\int_0^a r\,dr\,d\theta\). **Answer:** \(\pi a^2/4\).
55. Find the area enclosed by \(y=x\) and \(y=x^2\). **Answer:** \(1/6\) square units.
56. Set up a double integral for the area inside \(x^2+y^2=a^2\) and above the x-axis. **Answer:** \(\int_0^\pi\int_0^a r\,dr\,d\theta\) (value \(\pi a^2/2\)).
57. Evaluate \(\iiint_{0\le x,y,z\le1}xyz\,dV\). **Answer:** \(1/8\).
58. Set up a triple integral for the volume of the sphere \(x^2+y^2+z^2\le a^2\) in spherical coordinates. **Answer:** \(\int_0^{2\pi}\int_0^\pi\int_0^a r^2\sin\phi\,dr\,d\phi\,d\theta\); value \(4\pi a^3/3\).
59. Find the volume under \(z=4-x^2-y^2\) above the xy-plane. **Answer:** \(8\pi\) cubic units; use the disk \(0\le r\le2\) and integrate \(\int_0^{2\pi}\int_0^2(4-r^2)r\,dr\,d\theta\).
60. Find the volume of the tetrahedron in the first octant bounded by \(x+y+z=a\). **Answer:** \(a^3/6\).

## Coverage check

| Unit | Syllabus focus | Questions |
|---|---|---:|
| 1 | Inverse, rank, consistency, eigenvalues/eigenvectors, Cayley–Hamilton | 1–12 |
| 2 | Partial derivatives, homogeneous functions, Euler theorem, total/change of variables | 13–24 |
| 3 | Jacobians, Taylor/Maclaurin, extrema, Lagrange multipliers | 25–36 |
| 4 | Reduction formulae and Cartesian/parametric/polar curve tracing | 37–48 |
| 5 | Double/triple integrals, order/coordinate changes, area/volume/surface applications | 49–60 |

